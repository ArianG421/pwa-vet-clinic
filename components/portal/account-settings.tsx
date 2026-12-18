"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Download, KeyRound, Loader2, Mail, Smartphone, Trash2 } from "lucide-react";
import { InstallAppButton } from "@/components/install-app-button";
import { Link } from "@/lib/i18n/navigation";
import { localizePath } from "@/lib/i18n/localize-path";
import { changeMyEmail, deleteMyAccount, exportMyData } from "@/lib/server/actions/account";
import { Eyebrow } from "@/components/site/paw-icon";

const inputClass =
  "mt-1.5 w-full rounded-2xl border border-black/10 bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200";

function Section({ icon, title, children, danger }: { icon: ReactNode; title: string; children: ReactNode; danger?: boolean }) {
  return (
    <section
      className={`rounded-2xl border bg-surface p-5 sm:p-6 ${danger ? "border-red-200" : "border-black/5"}`}
    >
      <h2 className={`flex items-center gap-2 text-base font-semibold ${danger ? "text-red-700" : "text-ink"}`}>
        {icon} {title}
      </h2>
      <div className="mt-2 text-sm text-ink-muted">{children}</div>
    </section>
  );
}

export function AccountSettings({ email, isStaff }: { email: string | null; isStaff: boolean }) {
  const t = useTranslations("portal.account");
  const locale = useLocale();

  const [newEmail, setNewEmail] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailMessage, setEmailMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleEmail(e: FormEvent) {
    e.preventDefault();
    setEmailBusy(true);
    setEmailMessage(null);
    const result = await changeMyEmail({ email: newEmail });
    setEmailBusy(false);
    setEmailMessage(
      result.error !== null ? { ok: false, text: result.error } : { ok: true, text: t("emailSent", { email: newEmail }) }
    );
  }

  async function handleExport() {
    setExporting(true);
    setExportError(null);
    const result = await exportMyData();
    setExporting(false);
    if (result.error !== null) {
      setExportError(result.error);
      return;
    }
    const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mina-uppgifter-${result.data.exportedAt.slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleDelete(e: FormEvent) {
    e.preventDefault();
    if (!window.confirm(t("deleteConfirm"))) return;
    setDeleting(true);
    setDeleteError(null);
    const result = await deleteMyAccount({ password });
    if (result.error !== null) {
      setDeleting(false);
      setDeleteError(result.error);
      return;
    }
    window.location.assign(localizePath("/", locale));
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Eyebrow>{t("eyebrow")}</Eyebrow>
      <h1 className="mt-1 heading-lg">{t("title")}</h1>
      <p className="mt-2 max-w-md text-sm text-ink-muted">{t("subtitle")}</p>

      <div className="mt-8 space-y-5">
        <Section icon={<KeyRound className="h-4 w-4 text-brand-700" />} title={t("passwordTitle")}>
          <p>{t("passwordBody")}</p>
          <Link
            href="/reset-password"
            className="mt-3 inline-block rounded-full border border-black/10 px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-muted"
          >
            {t("changePassword")}
          </Link>
        </Section>

        <Section icon={<Mail className="h-4 w-4 text-brand-700" />} title={t("emailTitle")}>
          <p>{t("emailBody", { email: email ?? "—" })}</p>
          <form onSubmit={handleEmail} className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="new-email" className="text-sm font-medium text-ink">
                {t("newEmail")}
              </label>
              <input
                id="new-email"
                type="email"
                autoComplete="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className={inputClass}
              />
            </div>
            <button
              type="submit"
              disabled={emailBusy}
              className="flex items-center justify-center gap-2 rounded-full bg-brand-700 font-heading px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {emailBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              {emailBusy ? t("saving") : t("changeEmail")}
            </button>
          </form>
          {emailMessage && (
            <p role={emailMessage.ok ? "status" : "alert"} className={`mt-2 ${emailMessage.ok ? "text-brand-700" : "text-red-600"}`}>
              {emailMessage.text}
            </p>
          )}
        </Section>

        <Section icon={<Smartphone className="h-4 w-4 text-brand-700" />} title={t("appTitle")}>
          <p>{t("appBody")}</p>
          <div className="empty:hidden mt-4">
            <InstallAppButton />
          </div>
        </Section>

        <Section icon={<Download className="h-4 w-4 text-brand-700" />} title={t("exportTitle")}>
          <p>{t("exportBody")}</p>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="mt-3 inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-muted disabled:opacity-60"
          >
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {exporting ? t("exporting") : t("export")}
          </button>
          {exportError && (
            <p role="alert" className="mt-2 text-red-600">
              {exportError}
            </p>
          )}
        </Section>

        <Section icon={<Trash2 className="h-4 w-4" />} title={t("deleteTitle")} danger>
          <p>{t("deleteBody")}</p>
          {isStaff ? (
            <p className="mt-3 font-medium text-ink">{t("staffNote")}</p>
          ) : (
            <form onSubmit={handleDelete} className="mt-3 space-y-3">
              <div>
                <label htmlFor="delete-password" className="text-sm font-medium text-ink">
                  {t("deletePassword")}
                </label>
                <input
                  id="delete-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                />
              </div>
              {deleteError && (
                <p role="alert" className="text-red-600">
                  {deleteError}
                </p>
              )}
              <button
                type="submit"
                disabled={deleting}
                className="inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                {deleting ? t("deleting") : t("delete")}
              </button>
            </form>
          )}
        </Section>
      </div>
    </div>
  );
}
