"use client";

import { useTranslations } from "next-intl";
import { LayoutDashboard, PawPrint, CalendarDays, Gift, Tag, User, Settings } from "lucide-react";
import { AppNav } from "@/components/app-nav";

const PORTAL_NAV = [
  { href: "/portal", key: "dashboard", icon: LayoutDashboard },
  { href: "/portal/pets", key: "pets", icon: PawPrint },
  { href: "/portal/appointments", key: "appointments", icon: CalendarDays },
  { href: "/portal/rewards", key: "rewards", icon: Gift },
  { href: "/portal/offers", key: "offers", icon: Tag },
  { href: "/portal/profile", key: "profile", icon: User },
  { href: "/portal/account", key: "account", icon: Settings },
] as const;

export function PortalNav() {
  const t = useTranslations("portal.nav");
  return (
    <AppNav
      home="/portal"
      label={t("sectionLabel")}
      ariaLabel={t("sectionLabel")}
      items={PORTAL_NAV.map((i) => ({ href: i.href, label: t(i.key), icon: i.icon }))}
    />
  );
}
