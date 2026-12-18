import { getTranslations } from "next-intl/server";
import { AlertTriangle } from "lucide-react";
import { site } from "@/lib/site";

export type LegalDoc = "privacy" | "cookies" | "terms";

// Date of the current draft. Update it when the text changes.
export const LEGAL_UPDATED = "2026-12-18";

// Privacy policy, cookies and terms: drafts until the clinic has reviewed
// them (K9 in the project log), and labelled as such on the page.
export async function LegalPage({ doc, locale }: { doc: LegalDoc; locale: string }) {
  const t = await getTranslations({ locale, namespace: "legal" });
  const sections = t.raw(`${doc}.sections`) as { heading: string; body: string }[];
  const updated = new Intl.DateTimeFormat(locale === "sv" ? "sv-SE" : "en-GB", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${LEGAL_UPDATED}T00:00:00Z`));

  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p role="note" className="flex items-start gap-2 rounded-2xl bg-accent-50 p-4 text-sm text-accent-700">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        {t("draftNotice")}
      </p>
      <h1 className="mt-8 text-3xl font-semibold text-ink sm:text-4xl">{t(`${doc}.title`)}</h1>
      <p className="mt-2 text-sm text-ink-muted">{t("updated", { date: updated })}</p>
      <p className="mt-6 text-ink">{t(`${doc}.intro`)}</p>
      {sections.map((section) => (
        <section key={section.heading} className="mt-8">
          <h2 className="text-xl font-semibold text-ink">{section.heading}</h2>
          <p className="mt-2 whitespace-pre-line text-ink-muted">{section.body}</p>
        </section>
      ))}
      <section className="mt-8">
        <h2 className="text-xl font-semibold text-ink">{t("contactHeading")}</h2>
        <p className="mt-2 text-ink-muted">
          {t("contactBody", {
            email: site.email,
            phone: site.phone,
            address: `${site.name}, ${site.address.line1}, ${site.address.line2}`,
          })}
        </p>
      </section>
    </article>
  );
}
