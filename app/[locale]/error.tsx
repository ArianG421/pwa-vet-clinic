"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, RotateCw } from "lucide-react";
import { FullPageLoader } from "@/components/paw-loader";
import { Link } from "@/lib/i18n/navigation";
import { isLeaving } from "@/lib/hooks/use-leave-page";
import { reportClientError, tryAutoReload } from "@/lib/client-errors";

// Replaces Next.js's built-in "This page couldn't load" screen.
// 1. While we are deliberately leaving the page (sign-in, sign-out), an
//    error in the old page doesn't matter: keep the loader on screen.
// 2. Otherwise reload once, which fixes a cut-off request or a stale tab.
// 3. Only if that fails too, show a friendly page with a retry button.
export default function ErrorPage({ error }: { error: unknown; retry: () => void }) {
  const t = useTranslations("errorPage");
  const [mode, setMode] = useState<"pending" | "leaving" | "reloading" | "show">("pending");

  useEffect(() => {
    let next: "leaving" | "reloading" | "show";
    if (isLeaving()) next = "leaving";
    else next = tryAutoReload() ? "reloading" : "show";
    reportClientError(error, "segment", next);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- decided once, after mount (needs window)
    setMode(next);
  }, [error]);

  if (mode !== "show") return <FullPageLoader />;

  return (
    <main id="main-content" className="bg-pattern flex min-h-screen items-center justify-center px-4 py-16">
      <div className="card w-full max-w-md p-8 text-center" role="alert">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent-50 text-accent-700">
          <AlertTriangle className="h-6 w-6" aria-hidden />
        </span>
        <h1 className="mt-4 text-xl font-bold text-ink">{t("title")}</h1>
        <p className="mt-2 text-sm text-ink-muted">{t("body")}</p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <button type="button" onClick={() => window.location.reload()} className="btn btn-primary">
            <RotateCw className="h-4 w-4" aria-hidden /> {t("retry")}
          </button>
          <Link href="/" className="btn btn-outline">
            {t("home")}
          </Link>
        </div>
      </div>
    </main>
  );
}
