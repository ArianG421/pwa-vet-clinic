import { routing } from "./routing";

// Adds the locale prefix to an app path for full page loads
// (window.location), which bypass next-intl's Link. "/portal" stays
// "/portal" in English and becomes "/sv/portal" in Swedish.
export function localizePath(path: string, locale: string): string {
  if (locale === routing.defaultLocale || !path.startsWith("/")) return path;
  if (path === `/${locale}` || path.startsWith(`/${locale}/`) || path.startsWith(`/${locale}?`)) return path;
  return `/${locale}${path === "/" ? "" : path}`;
}
