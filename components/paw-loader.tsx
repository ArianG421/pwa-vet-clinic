"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { PawIcon } from "@/components/site/paw-icon";
import { logo } from "@/lib/site-images";

const SIZES = { sm: "h-4 w-4", md: "h-6 w-6", lg: "h-9 w-9" } as const;

// Four of the clinic's paws hopping one after another, in blue and orange.
// With reduced motion they stand still (see .paw-hop in globals.css).
export function BouncingPaws({ size = "md" }: { size?: keyof typeof SIZES }) {
  return (
    <div className="flex items-end gap-2" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <PawIcon
          key={i}
          className={`paw-hop ${SIZES[size]} ${i % 2 === 0 ? "text-brand-600" : "text-accent-400"} ${i % 2 === 1 ? "rotate-12" : "-rotate-12"}`}
          style={{ ["--paw-hop-delay" as string]: `${i * 0.14}s` }}
        />
      ))}
    </div>
  );
}

export function PawLoader({ label, size = "md" }: { label?: string; size?: "sm" | "md" }) {
  const t = useTranslations("common");
  const resolvedLabel = label ?? t("loading");

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-center" role="status" aria-live="polite">
      <BouncingPaws size={size} />
      {resolvedLabel && <p className="font-heading text-sm font-semibold text-ink-muted">{resolvedLabel}</p>}
      <span className="sr-only">{t("loadingAria")}</span>
    </div>
  );
}

// Full-screen loader for the moments between pages: after signing in, while
// the portal or CRM is being prepared on the server, and when signing out.
// It covers the page so the visitor never stares at a blank or frozen screen.
export function FullPageLoader({ label }: { label?: string }) {
  const t = useTranslations("common");
  return (
    <div className="bg-pattern fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 px-6 text-center" role="status" aria-live="polite">
      <Image src={logo.src} alt="" width={200} height={72} className="h-auto w-40" priority />
      <BouncingPaws size="lg" />
      <p className="font-heading text-lg font-bold text-ink">{label ?? t("oneMoment")}</p>
    </div>
  );
}
