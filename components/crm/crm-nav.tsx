"use client";

import { useTranslations } from "next-intl";
import { LayoutDashboard, Users, Target, Tag, DollarSign, ShieldCheck, Newspaper, ScrollText } from "lucide-react";
import { AppNav } from "@/components/app-nav";

const CRM_NAV = [
  { href: "/crm", key: "dashboard", icon: LayoutDashboard },
  { href: "/crm/customers", key: "customers", icon: Users },
  { href: "/crm/leads", key: "leads", icon: Target },
  { href: "/crm/offers", key: "offers", icon: Tag },
  { href: "/crm/blog", key: "blog", icon: Newspaper },
  { href: "/crm/pricing", key: "pricing", icon: DollarSign },
] as const;

// Visible to admins only; the page and its actions check the role again.
const ADMIN_NAV = [
  { href: "/crm/team", key: "team", icon: ShieldCheck },
  { href: "/crm/audit", key: "audit", icon: ScrollText },
] as const;

export function CrmNav({ isAdmin = false }: { isAdmin?: boolean }) {
  const t = useTranslations("crm.nav");
  const items = isAdmin ? [...CRM_NAV, ...ADMIN_NAV] : CRM_NAV;
  return (
    <AppNav
      home="/crm"
      label={t("sectionLabel")}
      ariaLabel={t("sectionLabel")}
      items={items.map((i) => ({ href: i.href, label: t(i.key), icon: i.icon }))}
    />
  );
}
