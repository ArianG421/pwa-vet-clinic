"use client";

import { useTranslations } from "next-intl";
import { LogOut } from "lucide-react";
import { useLeavePage } from "@/lib/hooks/use-leave-page";
import { signOut } from "@/lib/server/actions/auth";

export function SignOutButton({ tone = "light" }: { tone?: "light" | "dark" }) {
  const t = useTranslations("portal.layout");
  const { leave, show } = useLeavePage();

  async function handleSignOut() {
    show("signOut");
    await signOut();
    // Full page load so no cached private page stays on screen.
    leave("/", "signOut");
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className={`flex items-center gap-1.5 font-heading text-sm font-semibold ${tone === "dark" ? "text-white/80 hover:text-white" : "text-ink-muted hover:text-brand-700"}`}
    >
      <LogOut className="h-4 w-4" /> {t("signOut")}
    </button>
  );
}
