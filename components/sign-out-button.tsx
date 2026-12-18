"use client";

import { useLocale, useTranslations } from "next-intl";
import { LogOut } from "lucide-react";
import { localizePath } from "@/lib/i18n/localize-path";
import { signOut } from "@/lib/server/actions/auth";

export function SignOutButton() {
  const t = useTranslations("portal.layout");
  const locale = useLocale();

  async function handleSignOut() {
    await signOut();
    // Full page load so no cached private page stays on screen.
    window.location.assign(localizePath("/", locale));
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className="flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-brand-700"
    >
      <LogOut className="h-4 w-4" /> {t("signOut")}
    </button>
  );
}
