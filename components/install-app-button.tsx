"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, Download } from "lucide-react";
import { promptInstall } from "@/lib/pwa/install";
import { useInstallMethod } from "@/lib/pwa/use-install";

// A permanent "Install the app" entry, so the app can be installed even
// after the pop-up card was closed. Hidden where the browser can't install
// (or the app already runs installed); on iOS and Firefox it shows the steps.
export function InstallAppButton({ tone = "light" }: { tone?: "light" | "dark" }) {
  const t = useTranslations("install");
  const method = useInstallMethod();
  const [showSteps, setShowSteps] = useState(false);
  const stepsId = useId();

  if (method === "unavailable") return null;

  const muted = tone === "dark" ? "text-white/70" : "text-ink-muted";
  if (method === "installed") {
    return (
      <p className={`inline-flex items-center gap-2 text-sm ${muted}`}>
        <CheckCircle2 className="h-4 w-4" aria-hidden /> {t("alreadyInstalled")}
      </p>
    );
  }

  const buttonClass = tone === "dark" ? "btn btn-light btn-sm" : "btn btn-outline btn-sm";
  if (method === "prompt") {
    return (
      <button type="button" onClick={() => promptInstall()} className={buttonClass}>
        <Download className="h-4 w-4" aria-hidden /> {t("installApp")}
      </button>
    );
  }

  return (
    <div>
      <button type="button" aria-expanded={showSteps} aria-controls={stepsId} onClick={() => setShowSteps((v) => !v)} className={buttonClass}>
        <Download className="h-4 w-4" aria-hidden /> {t("installApp")}
      </button>
      <p id={stepsId} hidden={!showSteps} className={`mt-2 max-w-xs text-sm ${muted}`}>
        {method === "ios" ? t("iosBody") : t("firefoxBody")}
      </p>
    </div>
  );
}
