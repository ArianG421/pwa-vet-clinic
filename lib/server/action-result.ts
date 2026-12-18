import "server-only";
import { ZodError } from "zod";
import { AuthError } from "@/lib/server/auth";

// Shared result handling for server actions: every failure reaches the
// browser as a short generic message. Database errors are logged by code
// only, never passed through, since their details can reveal schema or
// echo submitted data.

export type ActionResult<T> = { data: T; error: null } | { data: null; error: string };

export class DbError extends Error {
  constructor(
    public readonly action: string,
    public readonly code: string | undefined
  ) {
    super(`${action} failed`);
  }
}

// A refusal whose message is safe and useful to show as-is, e.g. "You can't
// change your own role." Never put database or provider text in one.
export class UserFacingError extends Error {}

// Unwraps a Supabase response, throwing a DbError on failure.
export function must<T>(action: string, result: { data: T; error: unknown }): T {
  if (result.error) {
    const code = (result.error as { code?: unknown }).code;
    throw new DbError(action, typeof code === "string" ? code : undefined);
  }
  return result.data;
}

export async function runAction<T>(action: string, fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { data: await fn(), error: null };
  } catch (err) {
    if (err instanceof AuthError) {
      return {
        data: null,
        error:
          err.kind === "unauthenticated"
            ? "You must be signed in."
            : err.kind === "mfa_required"
              ? "Verify with your authenticator app to continue."
              : "You don't have access to this.",
      };
    }
    if (err instanceof UserFacingError) {
      return { data: null, error: err.message };
    }
    if (err instanceof ZodError) {
      return { data: null, error: "Some of the information is invalid. Please check and try again." };
    }
    if (err instanceof DbError) {
      console.error(`[action:${err.action}] database error`, err.code);
    } else {
      console.error(`[action:${action}] unexpected error`, err instanceof Error ? err.name : typeof err);
    }
    return { data: null, error: "Something went wrong. Please try again." };
  }
}
