"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { FullPageLoader } from "@/components/paw-loader";
import { localizePath } from "@/lib/i18n/localize-path";

// The hopping-paws screen shown while signing in or out and while the next
// page loads. It lives in one shared store and is drawn by <GlobalLoader />
// in the root layout, not by the form that started it: when a sign-in or
// sign-out changes the session cookie, Next.js re-renders the page on the
// server and the form (or the sign-out button) can disappear mid-way. The
// loader must stay on screen through that.

let label: string | null = null;
const listeners = new Set<() => void>();
function setLabel(next: string | null) {
  label = next;
  listeners.forEach((l) => l());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** True while a sign-in, sign-out or page change started by us is running. */
export function isLeaving() {
  return label !== null;
}

export type LeaveKind = "signIn" | "signOut" | "wait";

export function useLeavePage() {
  const locale = useLocale();
  const t = useTranslations("common");

  function labelFor(kind: LeaveKind, path?: string) {
    if (kind === "signOut") return t("signingOut");
    const bare = path ? path.replace(/^\/sv(?=\/|$)/, "") || "/" : "";
    if (bare.startsWith("/crm")) return t("openingCrm");
    if (bare.startsWith("/portal")) return t("openingPortal");
    return kind === "signIn" ? t("signingIn") : t("oneMoment");
  }

  return {
    // Show the loader at once, e.g. when the sign-in form is submitted.
    show: (kind: LeaveKind) => setLabel(labelFor(kind)),
    // Take it away again, e.g. when the password was wrong.
    hide: () => setLabel(null),
    // Full page load to `path`, so the proxy and every server component see
    // the new session, with the loader on top until the next page arrives.
    leave: (path: string, kind: LeaveKind = "wait") => {
      setLabel(labelFor(kind, path));
      window.location.assign(localizePath(path, locale));
    },
  };
}

export function GlobalLoader() {
  const current = useSyncExternalStore(subscribe, () => label, () => null);

  // Coming back with the browser's back button restores the old page from
  // the back/forward cache; take the loader away again.
  useEffect(() => {
    function onPageShow(e: PageTransitionEvent) {
      if (e.persisted) setLabel(null);
    }
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  return current ? <FullPageLoader label={current} /> : null;
}
