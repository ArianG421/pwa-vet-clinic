// HTTP security headers for every response, applied in next.config.ts.
//
// The CSP is static (no per-request nonce): a nonce would force every page
// to render dynamically, which costs speed and hosting for little gain on a
// site this size. Next.js needs inline scripts to hydrate, hence
// 'unsafe-inline' for scripts; every external origin is still listed
// explicitly, so injected <script src> from elsewhere is blocked.
//
// Add an origin here only for a service the site actually uses, never as a
// broad wildcard to make an integration "just work".

// Social post previews (components/social-previews.tsx). Remove these once
// the pending cookie decision replaces the live embeds with static cards.
const SOCIAL_SCRIPT_ORIGINS = ["https://www.instagram.com", "https://connect.facebook.net"];
const SOCIAL_FRAME_ORIGINS = ["https://www.instagram.com", "https://www.facebook.com"];

const PROVET_FALLBACK_ORIGIN = "https://provetcloud.com";

export type SecurityHeaderEnv = {
  supabaseUrl?: string;
  provetBookingUrl?: string;
  isDev: boolean;
};

function originOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

export function buildContentSecurityPolicy({ supabaseUrl, provetBookingUrl, isDev }: SecurityHeaderEnv): string {
  const supabase = originOf(supabaseUrl);
  const supabaseRealtime = supabase ? supabase.replace(/^https:/, "wss:") : null;
  const provet = originOf(provetBookingUrl) ?? PROVET_FALLBACK_ORIGIN;

  const directives: Record<string, (string | null)[]> = {
    "default-src": ["'self'"],
    // 'unsafe-eval' only in development, where React needs it for debugging.
    "script-src": ["'self'", "'unsafe-inline'", isDev ? "'unsafe-eval'" : null, ...SOCIAL_SCRIPT_ORIGINS],
    "style-src": ["'self'", "'unsafe-inline'"],
    // Avatars are served from Supabase Storage.
    "img-src": ["'self'", "data:", "blob:", supabase],
    "font-src": ["'self'"],
    "connect-src": ["'self'", supabase, supabaseRealtime],
    "frame-src": [provet, ...SOCIAL_FRAME_ORIGINS],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
    "upgrade-insecure-requests": [],
  };

  return Object.entries(directives)
    .map(([name, values]) => [name, ...values.filter((v): v is string => Boolean(v))].join(" "))
    .join("; ");
}

export function buildSecurityHeaders(env: SecurityHeaderEnv): { key: string; value: string }[] {
  return [
    { key: "Content-Security-Policy", value: buildContentSecurityPolicy(env) },
    // Two years. No `preload`: that is a hard-to-undo commitment for the whole
    // domain and should wait until the production domain is settled.
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Legacy counterpart of frame-ancestors 'none'.
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
    },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}
