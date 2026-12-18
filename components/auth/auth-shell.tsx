import Image from "next/image";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import { site } from "@/lib/site";
import { dogOutline, homeIntroImage, logo } from "@/lib/site-images";

// Shared frame for the sign-in, sign-up, password and MFA pages: the
// clinic's pattern behind a white card, and on wide screens a photo beside it.
export function AuthShell({ children }: { children: ReactNode }) {
  const t = useTranslations("login");
  return (
    <div className="bg-pattern flex min-h-screen flex-1 items-center">
      <div className="site-container grid items-center gap-12 py-12 lg:grid-cols-2">
        <div className="mx-auto w-full max-w-md">
          <Link href="/" className="mx-auto block w-fit">
            <Image src={logo.src} alt={site.name} width={167} height={60} className="h-14 w-auto" priority />
          </Link>
          <div className="card mt-8 p-7 sm:p-9">{children}</div>
          <p className="mt-6 text-center text-sm text-ink-muted">
            <Link href="/" className="font-heading font-semibold hover:text-brand-700">
              {t("backToSite")}
            </Link>
          </p>
        </div>
        <div className="relative mx-auto hidden w-full max-w-lg lg:block" aria-hidden>
          <Image
            src={homeIntroImage.src}
            alt=""
            width={homeIntroImage.width}
            height={homeIntroImage.height}
            sizes="32rem"
            className="photo-blob aspect-[4/5] w-full object-cover shadow-[0_30px_60px_-30px_rgba(45,46,51,0.5)]"
          />
          <Image
            src={dogOutline.src}
            alt=""
            width={dogOutline.width}
            height={dogOutline.height}
            className="absolute -bottom-6 -left-10 w-40 opacity-40"
          />
        </div>
      </div>
    </div>
  );
}

export const inputClass =
  "w-full rounded-full border border-black/10 bg-white py-3 px-5 text-[0.9375rem] text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200";

export const primaryButtonClass =
  "flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 font-heading px-6 py-3 text-[0.9375rem] font-bold text-white transition-colors hover:bg-brand-800 disabled:opacity-60";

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
