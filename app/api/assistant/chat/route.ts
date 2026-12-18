import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { getAssistantIndex } from "@/lib/data/assistant-index";
import {
  ASSISTANT_MAX_TOKENS,
  ASSISTANT_MODEL,
  buildNavigateTool,
  buildSystemPrompt,
  chatRequestSchema,
  readAssistantResponse,
  trimHistory,
  validPaths,
} from "@/lib/server/assistant";
import { RATE_LIMITS, checkRateLimit, getClientIp, tooManyRequests } from "@/lib/server/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const perIp = await checkRateLimit("assistant", ip, RATE_LIMITS.assistantPerIp);
  if (!perIp.allowed) return tooManyRequests(perIp);
  const perIpDaily = await checkRateLimit("assistant-day", ip, RATE_LIMITS.assistantPerIpDaily);
  if (!perIpDaily.allowed) return tooManyRequests(perIpDaily);
  const global = await checkRateLimit("assistant", "all", RATE_LIMITS.assistantGlobal);
  if (!global.allowed) return tooManyRequests(global, "The assistant is unavailable right now. Please try again tomorrow.");

  const body = await request.json().catch(() => null);
  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "ANTHROPIC_API_KEY isn't configured yet.", configured: false }, { status: 503 });
  }

  const { locale, messages } = parsed.data;
  const index = await getAssistantIndex(locale);
  const paths = validPaths(index);

  // A visitor is waiting: fail fast rather than retry for long.
  const client = new Anthropic({ apiKey, timeout: 20_000, maxRetries: 1 });
  const started = Date.now();

  let response: Anthropic.Message;
  try {
    response = await client.messages.create({
      model: ASSISTANT_MODEL,
      max_tokens: ASSISTANT_MAX_TOKENS,
      // Short factual answers: low effort keeps replies quick and cheap.
      output_config: { effort: "low" },
      // Tools and system prompt only change when prices, offers or the
      // date change, so they are cached between visitors.
      tools: [buildNavigateTool(paths)],
      system: [{ type: "text", text: buildSystemPrompt(locale, index), cache_control: { type: "ephemeral" } }],
      messages: trimHistory(messages),
    });
  } catch (error) {
    // Status and error type only; never the visitor's messages.
    const status = error instanceof Anthropic.APIError ? error.status : "network";
    console.error(JSON.stringify({ event: "assistant_error", model: ASSISTANT_MODEL, status, ms: Date.now() - started }));
    const busy = error instanceof Anthropic.RateLimitError;
    return NextResponse.json({ error: "The assistant is unavailable right now." }, { status: busy ? 503 : 502 });
  }

  const result = readAssistantResponse(response, locale, paths);

  // Usage for cost tracking, without any message content.
  console.info(
    JSON.stringify({
      event: "assistant_reply",
      model: response.model,
      stop: response.stop_reason,
      outcome: result.outcome,
      suggestion: result.suggestion?.path ?? null,
      input: response.usage.input_tokens,
      output: response.usage.output_tokens,
      cacheRead: response.usage.cache_read_input_tokens ?? 0,
      cacheWrite: response.usage.cache_creation_input_tokens ?? 0,
      ms: Date.now() - started,
    })
  );

  return NextResponse.json({ reply: result.reply, suggestion: result.suggestion });
}
