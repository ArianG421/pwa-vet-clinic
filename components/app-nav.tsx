"use client";

import Image from "next/image";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/lib/i18n/navigation";
import { site } from "@/lib/site";
import { logo } from "@/lib/site-images";

export type AppNavItem = { href: string; label: string; icon: LucideIcon };

// Header for the signed-in areas (My pages and the staff CRM): the clinic's
// logo and a label, the section's menu as pills, and the way back to the
// public site. Same look as the public header, but compact.
export function AppNav({ home, label, items, ariaLabel }: { home: string; label: string; items: AppNavItem[]; ariaLabel: string }) {
  const pathname = usePathname();
  const tCommon = useTranslations("common");

  const pill = (active: boolean, size: "md" | "sm") =>
    `flex shrink-0 items-center gap-1.5 rounded-full font-heading font-semibold transition-colors ${
      size === "md" ? "px-3.5 py-2 text-[0.9375rem]" : "px-3 py-1.5 text-sm"
    } ${active ? "bg-brand-50 text-brand-800" : "text-ink-muted hover:bg-beige hover:text-ink"}`;

  return (
    <header className="sticky top-0 z-50 border-b border-black/5 bg-white/95 backdrop-blur">
      <div className="site-container flex h-[4.5rem] items-center justify-between gap-4">
        <Link href={home} className="flex shrink-0 items-center gap-3">
          <Image src={logo.src} alt={site.name} width={111} height={40} className="h-10 w-auto" priority />
          <span className="hidden rounded-full bg-accent-50 px-3 py-1 font-heading text-xs font-bold uppercase tracking-[0.12em] text-accent-700 sm:inline">
            {label}
          </span>
        </Link>

        <nav className="hidden items-center gap-1 xl:flex" aria-label={ariaLabel}>
          {items.map((item) => {
            const active = pathname === item.href;
            return (
              <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={pill(active, "md")}>
                <item.icon className="h-4 w-4" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/"
          aria-label={tCommon("backToSite")}
          className="flex shrink-0 items-center gap-1.5 rounded-full p-2 font-heading text-sm font-semibold text-ink-muted hover:bg-beige hover:text-brand-700"
        >
          {/* Text only where there's room next to the full menu. */}
          <ArrowLeft className="h-4 w-4" aria-hidden />{" "}
          <span className="hidden sm:inline xl:hidden 2xl:inline" aria-hidden>
            {tCommon("backToSite")}
          </span>
        </Link>
      </div>

      <nav className="flex items-center gap-1 overflow-x-auto border-t border-black/5 px-3 py-2 xl:hidden" aria-label={ariaLabel}>
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={pill(active, "sm")}>
              <item.icon className="h-3.5 w-3.5" aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
