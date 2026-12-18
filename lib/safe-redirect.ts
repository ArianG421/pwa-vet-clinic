// Turns an untrusted "where to go next" value (query string, form field)
// into a same-site path. Anything that could leave the site, such as
// "//evil.example", "https://evil.example" or "/\evil.example", falls back
// to the default. Absolute URLs are accepted only when they point at
// `origin` itself, and are reduced to their path.
export function safeRedirectPath(value: unknown, fallback = "/portal", origin?: string): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 512) return fallback;

  let candidate = value;
  if (origin && /^https?:\/\//i.test(candidate)) {
    try {
      const url = new URL(candidate);
      if (url.origin !== origin) return fallback;
      candidate = url.pathname + url.search;
    } catch {
      return fallback;
    }
  }

  if (!candidate.startsWith("/") || candidate.startsWith("//") || candidate.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\\]/.test(candidate)) return fallback;
  return candidate;
}
