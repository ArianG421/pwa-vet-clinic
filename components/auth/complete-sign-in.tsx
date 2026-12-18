"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { AuthShell, FormError } from "@/components/auth/auth-shell";
import { Link } from "@/lib/i18n/navigation";
import { FullPageLoader } from "@/components/paw-loader";
import { useLeavePage } from "@/lib/hooks/use-leave-page";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { completeSessionFromLink } from "@/lib/server/actions/auth";

// Reads the tokens Supabase puts in the URL fragment (#access_token=…),
// removes them from the address bar at once, and lets the server verify
// them and set the session cookie.
export function CompleteSignIn() {
  const t = useTranslations("login");
  const { leave } = useLeavePage();
  const searchParams = useSearchParams();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");
    const type = params.get("type");
    const next = safeRedirectPath(searchParams.get("next"));

    const pending =
      accessToken && refreshToken ? completeSessionFromLink({ accessToken, refreshToken }) : Promise.resolve(null);
    pending.then((result) => {
      if (!result?.ok) {
        setFailed(true);
        return;
      }
      // Invited staff and password resets choose a password first.
      const destination = type === "invite" || type === "recovery" ? "/reset-password" : next;
      leave(destination, "signIn");
    });
    // leave() is recreated each render; the link is read once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  if (!failed) return <FullPageLoader label={t("completing")} />;

  return (
    <AuthShell>
      {failed ? (
        <>
          <FormError message={t("linkError")} />
          <Link href="/login" className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:text-brand-800">
            {t("submit")}
          </Link>
        </>
      ) : null}
    </AuthShell>
  );
}
