"use client";

import { useTranslations } from "next-intl";
import { LogOut } from "lucide-react";
import { useLeavePage } from "@/lib/hooks/use-leave-page";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export function SignOutButton({ tone = "light" }: { tone?: "light" | "dark" }) {
  const t = useTranslations("portal.layout");
  const { leave, show } = useLeavePage();

  async function handleSignOut() {
    show("signOut");
    // Signed out in the browser, not with a server action: a server action
    // that clears the cookie makes Next.js re-render this private page at
    // once, and that render's own redirect raced our page load below and
    // could end on the browser's "This page couldn't load".
    if (isSupabaseConfigured) await createClient().auth.signOut().catch(() => undefined);
    // Full page load so no cached private page stays on screen.
    leave("/", "signOut");
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className={`-my-1 flex items-center gap-1.5 py-1 font-heading text-sm font-semibold ${tone === "dark" ? "text-white/80 hover:text-white" : "text-ink-muted hover:text-brand-700"}`}
    >
      <LogOut className="h-4 w-4" /> {t("signOut")}
    </button>
  );
}
