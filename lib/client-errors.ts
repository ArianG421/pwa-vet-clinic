"use client";

// Shared by app/[locale]/error.tsx and app/global-error.tsx: report what
// went wrong, and decide whether to recover with one automatic reload.

const RELOAD_KEY = "oresundsvet-error-reload";
const RELOAD_WINDOW_MS = 60_000;

function describe(error: unknown): { message: string; digest?: string; name?: string } {
  if (error instanceof Error) {
    const digest = (error as Error & { digest?: string }).digest;
    return { message: error.message, digest, name: error.name };
  }
  return { message: String(error) };
}

// Sends the error to /api/client-error so it shows up in the server logs.
// Only the message, the error's digest and the path without query string:
// no form contents, no e-mail addresses in the URL.
export function reportClientError(error: unknown, boundary: "segment" | "global", handled: string) {
  try {
    const { message, digest, name } = describe(error);
    const body = JSON.stringify({
      boundary,
      handled,
      name: name?.slice(0, 60),
      message: message.slice(0, 300),
      digest: digest?.slice(0, 60),
      path: window.location.pathname.slice(0, 200),
    });
    const sent = navigator.sendBeacon?.("/api/client-error", new Blob([body], { type: "application/json" }));
    if (!sent) {
      void fetch("/api/client-error", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(
        () => undefined,
      );
    }
  } catch {
    // Reporting must never cause a second error.
  }
}

// One automatic reload per minute: most of these errors are a request cut
// off by a phone network or a tab opened before a new deploy, and a fresh
// page load fixes them. A second error within the minute shows the page.
export function tryAutoReload(): boolean {
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Date.now() - last < RELOAD_WINDOW_MS) return false;
    window.sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false; // Without storage we can't prevent a reload loop.
  }
  window.location.reload();
  return true;
}
