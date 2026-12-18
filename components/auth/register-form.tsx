"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, Loader2 } from "lucide-react";
import { AuthShell, Field, FormError, inputClass, primaryButtonClass } from "@/components/auth/auth-shell";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/auth/features";
import { Link } from "@/lib/i18n/navigation";
import { signUp } from "@/lib/server/actions/auth";

export function RegisterForm() {
  const t = useTranslations("register");
  const tErr = useTranslations("authErrors");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = await signUp({ email, password, fullName });
    setBusy(false);
    if (!result.ok) {
      setError(tErr(result.code));
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <AuthShell>
        <div className="text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-brand-600" />
          <h1 className="mt-3 text-lg font-semibold text-ink">{t("doneTitle")}</h1>
          <p className="mt-2 text-sm text-ink-muted">{t("doneBody", { email })}</p>
          <Link href="/login" className="mt-6 inline-block text-sm font-semibold text-brand-700 hover:text-brand-800">
            {t("logIn")}
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <h1 className="text-xl font-semibold text-ink">{t("title")}</h1>
      <p className="mt-1.5 text-sm text-ink-muted">{t("subtitle")}</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <Field id="fullName" label={t("fullName")}>
          <input
            id="fullName"
            autoComplete="name"
            required
            maxLength={200}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={inputClass}
          />
        </Field>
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
        <Field id="password" label={t("password")} hint={t("passwordHint", { min: PASSWORD_MIN_LENGTH })}>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={PASSWORD_MIN_LENGTH}
            maxLength={PASSWORD_MAX_LENGTH}
            aria-describedby="password-hint"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </Field>

        <FormError message={error} />

        <button type="submit" disabled={busy} className={primaryButtonClass}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {busy ? t("creating") : t("submit")}
        </button>
      </form>

      <p className="mt-6 border-t border-black/5 pt-6 text-center text-sm text-ink-muted">
        {t("haveAccount")}{" "}
        <Link href="/login" className="font-semibold text-brand-700 hover:text-brand-800">
          {t("logIn")}
        </Link>
      </p>
    </AuthShell>
  );
}
