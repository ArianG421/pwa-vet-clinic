"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Download, MoreVertical, Share, X } from "lucide-react";
import { site } from "@/lib/site";
import { dismissInstall, isDismissed, promptInstall } from "@/lib/pwa/install";
import { useInstallMethod } from "@/lib/pwa/use-install";

// The card that offers to install the app. It appears when the browser can
// install it (Chrome, Edge) or on iOS and Firefox with written steps, and
// "Not now" hides it for 30 days. The same offer is always available from
// the "Install the app" button in the footer and on the account page.
export function InstallPrompt() {
  const t = useTranslations("install");
  const method = useInstallMethod();
  const [dismissed, setDismissed] = useState(true);
  const [justInstalled, setJustInstalled] = useState(false);

  // localStorage is only readable after hydration.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDismissed(isDismissed());
  }, []);

  function dismiss() {
    dismissInstall();
    setDismissed(true);
  }

  async function handleInstall() {
    const outcome = await promptInstall();
    if (outcome === "accepted") {
      setJustInstalled(true);
      window.setTimeout(() => setDismissed(true), 4000);
    } else {
      dismiss();
    }
  }

  const offer = method === "prompt" || method === "ios" || method === "firefox";
  if (dismissed || (!offer && !justInstalled)) return null;

  return (
    <div
      role="dialog"
      aria-label={t("title", { shortName: site.shortName })}
      className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-4 sm:justify-start sm:pl-6"
    >
      <div className="bg-card-pattern flex w-full max-w-sm items-start gap-3 rounded-3xl p-4 shadow-2xl shadow-black/20 ring-1 ring-black/5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
          <Image src="/icons/icon-192.png" alt="" width={40} height={40} className="h-9 w-9 rounded-lg" />
        </span>

        <div className="min-w-0 flex-1">
          {justInstalled ? (
            <>
              <p className="font-heading text-base font-bold text-ink">{t("installedTitle")}</p>
              <p className="mt-0.5 text-sm text-ink-muted">{t("installedBody")}</p>
            </>
          ) : (
            <>
              <p className="font-heading text-base font-bold text-ink">{t("title", { shortName: site.shortName })}</p>
              <p className="mt-0.5 text-sm text-ink-muted">
                {method === "ios" ? t("iosBody") : method === "firefox" ? t("firefoxBody") : t("body")}
              </p>
              <div className="mt-3 flex items-center gap-4">
                {method === "prompt" ? (
                  <button type="button" onClick={handleInstall} className="btn btn-primary btn-sm">
                    <Download className="h-4 w-4" aria-hidden /> {t("installButton")}
                  </button>
                ) : (
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-brand-700" aria-hidden>
                    {method === "ios" ? <Share className="h-4 w-4" /> : <MoreVertical className="h-4 w-4" />}
                  </span>
                )}
                <button type="button" onClick={dismiss} className="text-sm font-semibold text-ink-muted hover:text-ink">
                  {t("notNow")}
                </button>
              </div>
            </>
          )}
        </div>

        <button type="button" onClick={dismiss} aria-label={t("dismissAria")} className="shrink-0 rounded-full p-1 text-ink-muted hover:bg-white hover:text-ink">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
