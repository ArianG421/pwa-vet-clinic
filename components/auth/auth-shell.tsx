import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import { site } from "@/lib/site";

// Shared frame for the sign-in, sign-up, password and MFA pages.
export function AuthShell({ children }: { children: ReactNode }) {
  const t = useTranslations("login");
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-16 sm:px-6">
      <Link href="/" aria-label={site.shortName} className="mx-auto flex items-center gap-2 font-semibold text-ink">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/logo-mark.png" alt="" width={40} height={40} className="h-10 w-10" />
      </Link>
      <div className="mt-8 rounded-3xl border border-black/5 bg-surface p-8 shadow-sm">{children}</div>
      <p className="mt-6 text-center text-xs text-ink-muted">
        <Link href="/" className="hover:text-brand-700">
          {t("backToSite")}
        </Link>
      </p>
    </div>
  );
}

export const inputClass =
  "w-full rounded-xl border border-black/10 bg-surface py-2.5 px-4 text-sm text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200";

export const primaryButtonClass =
  "flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:opacity-60";

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-start gap-1.5 text-sm text-red-600">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {message}
    </p>
  );
}

export function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <div className="mt-1.5">{children}</div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
