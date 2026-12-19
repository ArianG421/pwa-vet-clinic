"use client";

import { useEffect, useState } from "react";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/quicksand";
import "./globals.css";
import { isLeaving } from "@/lib/hooks/use-leave-page";
import { reportClientError, tryAutoReload } from "@/lib/client-errors";

// Last line of defence, when the root layout itself fails. Same rules as
// app/[locale]/error.tsx (loader while leaving, one automatic reload, then a
// friendly page), but without the layout there are no translations here.
const TEXT = {
  sv: {
    title: "Sidan kunde inte visas",
    body: "Något gick fel när sidan laddades. Försök igen om en stund.",
    retry: "Försök igen",
    home: "Till startsidan",
    wait: "Ett ögonblick…",
  },
  en: {
    title: "The page couldn't be shown",
    body: "Something went wrong while loading the page. Please try again in a moment.",
    retry: "Try again",
    home: "Go to the home page",
    wait: "One moment…",
  },
};

export default function GlobalError({ error }: { error: unknown; retry: () => void }) {
  const [mode, setMode] = useState<"pending" | "show">("pending");
  const [lang, setLang] = useState<"sv" | "en">("sv");

  useEffect(() => {
    const sv = window.location.pathname === "/sv" || window.location.pathname.startsWith("/sv/");
    const handled = isLeaving() ? "leaving" : tryAutoReload() ? "reloading" : "show";
    reportClientError(error, "global", handled);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- decided once, after mount (needs window)
    setLang(sv ? "sv" : "en");
    if (handled === "show") setMode("show");
  }, [error]);

  const t = TEXT[lang];
  return (
    <html lang={lang}>
      <body className="bg-pattern flex min-h-screen items-center justify-center bg-beige px-4 text-ink">
        {mode === "pending" ? (
          <p role="status" className="font-heading text-lg font-bold">
            {t.wait}
          </p>
        ) : (
          <main className="card w-full max-w-md p-8 text-center" role="alert">
            <h1 className="text-xl font-bold">{t.title}</h1>
            <p className="mt-2 text-sm text-ink-muted">{t.body}</p>
            <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
              <button type="button" onClick={() => window.location.reload()} className="btn btn-primary">
                {t.retry}
              </button>
              <a href={lang === "sv" ? "/sv" : "/"} className="btn btn-outline">
                {t.home}
              </a>
            </div>
          </main>
        )}
      </body>
    </html>
  );
}
