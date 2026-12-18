"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, Loader2 } from "lucide-react";
import { AuthShell, Field, FormError, inputClass, primaryButtonClass } from "@/components/auth/auth-shell";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/auth/features";
import { Link } from "@/lib/i18n/navigation";
import { localizePath } from "@/lib/i18n/localize-path";
import { requestPasswordReset, updatePassword } from "@/lib/server/actions/auth";

// Two modes: without a session, ask for the e-mail and send a reset link;
// with one (after following the link, or when signed in), set a new password.
export function ResetPasswordForm({ signedInEmail }: { signedInEmail: string | null | undefined }) {
  const t = useTranslations("resetPassword");
  const locale = useLocale();
  const tErr = useTranslations("authErrors");
  const hasSession = signedInEmail !== undefined;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRequest(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = await requestPasswordReset({ email });
    setBusy(false);
    if (!result.ok) return setError(tErr(result.code));
    setDone(true);
  }

  async function handleSet(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) return setError(t("mismatch"));
    setBusy(true);
    setError(null);
    const result = await updatePassword({ password });
    setBusy(false);
    if (!result.ok) {
      // Accounts with MFA must verify the second factor before changing it.
      if (result.code === "mfa_required") {
        window.location.assign(localizePath("/mfa?redirect=/reset-password", locale));
        return;
      }
      return setError(tErr(result.code));
    }
    setDone(true);
  }

  if (done) {
    return (
      <AuthShell>
        <div className="text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-brand-600" />
          <h1 className="mt-3 text-lg font-semibold text-ink">{hasSession ? t("savedTitle") : t("sentTitle")}</h1>
          <p className="mt-2 text-sm text-ink-muted">{hasSession ? t("savedBody") : t("sentBody", { email })}</p>
          {hasSession ? (
            <a href={localizePath("/portal", locale)} className="mt-6 inline-block text-sm font-semibold text-brand-700 hover:text-brand-800">
              {t("continue")}
            </a>
          ) : (
            <Link href="/login" className="mt-6 inline-block text-sm font-semibold text-brand-700 hover:text-brand-800">
              {t("backToLogin")}
            </Link>
          )}
        </div>
      </AuthShell>
    );
  }

  if (hasSession) {
    return (
      <AuthShell>
        <h1 className="text-xl font-semibold text-ink">{t("setTitle")}</h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          {signedInEmail ? t("setSubtitle", { email: signedInEmail }) : t("setSubtitleNoEmail")}
        </p>
        <form onSubmit={handleSet} className="mt-6 space-y-4">
          <Field id="password" label={t("newPassword")}>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={PASSWORD_MIN_LENGTH}
              maxLength={PASSWORD_MAX_LENGTH}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field id="confirm" label={t("confirmPassword")}>
            <input
              id="confirm"
              type="password"
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={inputClass}
            />
          </Field>
          <FormError message={error} />
          <button type="submit" disabled={busy} className={primaryButtonClass}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? t("saving") : t("save")}
          </button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <h1 className="text-xl font-semibold text-ink">{t("requestTitle")}</h1>
      <p className="mt-1.5 text-sm text-ink-muted">{t("requestSubtitle")}</p>
      <form onSubmit={handleRequest} className="mt-6 space-y-4">
        <Field id="email" label={t("email")}>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </Field>
        <FormError message={error} />
        <button type="submit" disabled={busy} className={primaryButtonClass}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {busy ? t("sending") : t("send")}
        </button>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-semibold text-brand-700 hover:text-brand-800">
          {t("backToLogin")}
        </Link>
      </p>
    </AuthShell>
  );
}
