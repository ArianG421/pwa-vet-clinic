"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Clock } from "lucide-react";
import { useLeavePage } from "@/lib/hooks/use-leave-page";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { IDLE_STORAGE_KEY, idleState, parseStoredActivity, secondsLeft } from "@/lib/staff-idle";

const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "mousemove", "scroll"] as const;
const WRITE_EVERY_MS = 15_000; // at most one storage write per 15 s of activity
const CHECK_EVERY_MS = 1_000;

function readActivity(): number | null {
  try {
    return parseStoredActivity(window.localStorage.getItem(IDLE_STORAGE_KEY), Date.now());
  } catch {
    return null;
  }
}

function writeActivity(at: number) {
  try {
    window.localStorage.setItem(IDLE_STORAGE_KEY, String(at));
  } catch {
    // Private mode without storage: the in-memory time below still works.
  }
}

// Signs staff out after 30 minutes without activity in any tab, with a
// warning from 25 minutes. Mounted on staff pages (CRM, and the portal when
// the user is staff). On load, a session idle for longer than the limit (a
// laptop left closed) is ended at once.
export function IdleGuard() {
  const t = useTranslations("crm.idle");
  const { show, leave } = useLeavePage();
  const lastRef = useRef<number>(0);
  const lastWriteRef = useRef(0);
  const endingRef = useRef(false);
  const [warning, setWarning] = useState(false);
  const [left, setLeft] = useState(0);
  const continueRef = useRef<HTMLButtonElement>(null);

  const signOutNow = useCallback(async () => {
    if (endingRef.current) return;
    endingRef.current = true;
    show("signOut");
    try {
      window.localStorage.removeItem(IDLE_STORAGE_KEY);
    } catch {}
    if (isSupabaseConfigured) await createClient().auth.signOut().catch(() => undefined);
    leave("/login?reason=idle", "signOut");
  }, [leave, show]);

  // The effect below must run once per mount: re-running it marks the user
  // active. useLeavePage's functions aren't stable, so reach them via a ref.
  const signOutRef = useRef(signOutNow);
  useEffect(() => {
    signOutRef.current = signOutNow;
  }, [signOutNow]);

  const markActive = useCallback((force = false) => {
    const now = Date.now();
    lastRef.current = Math.max(lastRef.current, now);
    if (force || now - lastWriteRef.current >= WRITE_EVERY_MS) {
      lastWriteRef.current = now;
      writeActivity(now);
    }
  }, []);

  useEffect(() => {
    const now = Date.now();
    const stored = readActivity();
    if (stored !== null && idleState(stored, now) === "expired") {
      void signOutRef.current();
      return;
    }
    markActive(true);

    // While the warning shows, only the button counts as activity, so a
    // stray mouse move doesn't silently cancel it.
    const warningRef = { current: false };
    // Browsers fire synthetic mousemove events when the content under a
    // still pointer changes (a re-render, the warning itself). Only a pointer
    // that actually moved counts, or an unattended screen would stay signed in.
    const pointer = { x: -1, y: -1 };
    const onActivity = (event: Event) => {
      if (event.type === "mousemove") {
        const { screenX, screenY } = event as MouseEvent;
        if (screenX === pointer.x && screenY === pointer.y) return;
        const first = pointer.x === -1;
        pointer.x = screenX;
        pointer.y = screenY;
        if (first) return;
      }
      if (!warningRef.current) markActive();
    };

    const tick = () => {
      if (endingRef.current) return;
      const stored = readActivity();
      const last = Math.max(lastRef.current, stored ?? 0);
      lastRef.current = last;
      const now = Date.now();
      const state = idleState(last, now);
      if (state === "expired") {
        void signOutRef.current();
        return;
      }
      warningRef.current = state === "warning";
      setWarning(state === "warning");
      setLeft(secondsLeft(last, now));
    };

    for (const event of ACTIVITY_EVENTS) window.addEventListener(event, onActivity, { passive: true });
    const timer = window.setInterval(tick, CHECK_EVERY_MS);
    // A tab coming back from sleep checks at once.
    document.addEventListener("visibilitychange", tick);
    return () => {
      for (const event of ACTIVITY_EVENTS) window.removeEventListener(event, onActivity);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [markActive]);

  useEffect(() => {
    if (warning) continueRef.current?.focus();
  }, [warning]);

  if (!warning) return null;
  const minutes = Math.floor(left / 60);
  const seconds = String(left % 60).padStart(2, "0");

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4" role="alertdialog" aria-modal="true" aria-labelledby="idle-title" aria-describedby="idle-body">
      <div className="card w-full max-w-md p-6 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent-50 text-accent-700">
          <Clock className="h-6 w-6" aria-hidden />
        </span>
        <h2 id="idle-title" className="mt-4 text-xl font-bold text-ink">{t("title")}</h2>
        <p id="idle-body" className="mt-2 text-sm text-ink-muted">{t("body")}</p>
        <p className="mt-4 font-heading text-3xl font-bold tabular-nums text-ink" aria-live="off">
          {minutes}:{seconds}
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <button
            ref={continueRef}
            type="button"
            onClick={() => {
              markActive(true);
              setWarning(false);
            }}
            className="btn btn-primary"
          >
            {t("stay")}
          </button>
          <button type="button" onClick={() => void signOutNow()} className="btn btn-outline">
            {t("signOut")}
          </button>
        </div>
      </div>
    </div>
  );
}
