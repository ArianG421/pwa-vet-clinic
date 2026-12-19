"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { CheckCircle2, Loader2 } from "lucide-react";
import { AuthShell, Field, FormError, inputClass, primaryButtonClass } from "@/components/auth/auth-shell";
import { AUTH_FEATURES } from "@/lib/auth/features";
import { Link } from "@/lib/i18n/navigation";
import { useLeavePage } from "@/lib/hooks/use-leave-page";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { callAuth } from "@/lib/auth/auth-client";
import { sendLoginCode, type AuthErrorCode } from "@/lib/server/actions/auth";
import { setRememberMe as persistRememberMe } from "@/lib/supabase/remember";

type Mode = "password" | "code" | "codeSent";

export function LoginForm() {
  const t = useTranslations("login");
  const tErr = useTranslations("authErrors");
  const searchParams = useSearchParams();
  const redirect = safeRedirectPath(searchParams.get("redirect"));
  const linkError = searchParams.get("error") === "link";
  const idleSignOut = searchParams.get("reason") === "idle";

  const [mode, setMode] = useState<Mode>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(linkError ? t("linkError") : null);

  const { leave, show, hide } = useLeavePage();

  function showError(code: AuthErrorCode) {
    hide();
    setError(tErr(code));
    setBusy(false);
  }

  // A full page load after sign-in, so every server component and the
  // proxy see the new session cookie.
  function go(next: string) {
    leave(next, "signIn");
  }

  async function handlePassword(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    persistRememberMe(rememberMe);
    show("signIn");
    const result = await callAuth("signIn", { email, password, redirect });
    if (!result.ok) return showError(result.code);
    go(result.data.next);
  }

  async function handleSendCode(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    persistRememberMe(rememberMe);
    const result = await sendLoginCode({ email, redirect });
    if (!result.ok) return showError(result.code);
    setBusy(false);
    setMode("codeSent");
  }

  async function handleVerifyCode(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    show("signIn");
    const result = await callAuth("verifyCode", { email, code, redirect });
    if (!result.ok) return showError(result.code);
    go(result.data.next);
  }

  if (mode === "codeSent") {
    return (
      <AuthShell>
        <div className="text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-brand-600" />
          <h1 className="mt-3 text-xl font-bold text-ink">{t("codeSentTitle")}</h1>
          <p className="mt-2 text-sm text-ink-muted">{t("codeSentBody", { email })}</p>
        </div>
        <form onSubmit={handleVerifyCode} className="mt-6 space-y-4">
          <Field id="code" label={t("codeLabel")}>
            <input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className={`${inputClass} text-center tracking-[0.3em]`}
            />
          </Field>
          <FormError message={error} />
          <button type="submit" disabled={busy || code.length !== 6} className={primaryButtonClass}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? t("verifying") : t("verifyCode")}
          </button>
        </form>
        <button
          type="button"
          onClick={() => setMode("code")}
          className="mt-6 w-full text-center text-sm font-semibold text-brand-700 hover:text-brand-800"
        >
          {t("useDifferentEmail")}
        </button>
      </AuthShell>
    );
  }

  const isCode = mode === "code";

  return (
    <AuthShell>
      <h1 className="text-2xl font-bold text-ink">{t("title")}</h1>
      <p className="mt-1.5 text-sm text-ink-muted">{t("subtitle")}</p>
      {idleSignOut && (
        <p role="status" className="mt-4 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800">
          {t("idleSignedOut")}
        </p>
      )}

      <form onSubmit={isCode ? handleSendCode : handlePassword} className="mt-6 space-y-4">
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

        {!isCode && (
          <Field id="password" label={t("password")}>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
          </Field>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-sm text-ink-muted">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-black/20 text-brand-700 focus:ring-brand-200"
            />
            {t("rememberMe")}
          </label>
          {!isCode && (
            <Link href="/reset-password" className="-my-1 py-1 text-sm font-medium text-brand-700 hover:text-brand-800">
              {t("forgotPassword")}
            </Link>
          )}
        </div>

        <FormError message={error} />

        <button type="submit" disabled={busy} className={primaryButtonClass}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {isCode ? t("sendCode") : busy ? t("signingIn") : t("submit")}
        </button>
      </form>

      {AUTH_FEATURES.emailCode && (
        <button
          type="button"
          onClick={() => {
            setError(null);
            setMode(isCode ? "password" : "code");
          }}
          className="mt-4 w-full text-center text-sm font-medium text-brand-700 hover:text-brand-800"
        >
          {isCode ? t("usePassword") : t("useCode")}
        </button>
      )}

      <p className="mt-6 border-t border-black/5 pt-6 text-center text-sm text-ink-muted">
        {t("noAccount")}{" "}
        <Link href="/register" className="font-semibold text-brand-700 hover:text-brand-800">
          {t("createAccount")}
        </Link>
      </p>
    </AuthShell>
  );
}
