import { useTranslations } from "next-intl";
import { Clock, Phone } from "lucide-react";
import { site } from "@/lib/site";

// Slim footer for My pages and the CRM: the clinic's phone and hours, so a
// customer with a question never has to leave the portal to find them.
export function AppFooter() {
  const t = useTranslations("footer");
  return (
    <footer className="bg-night text-sm text-white/70">
      <div className="site-container flex flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between">
        <p>{t("copyright", { year: new Date().getFullYear(), siteName: site.name })}</p>
        <p className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <a href={site.phoneHref} className="-my-1 inline-flex items-center gap-1.5 py-1 hover:text-white">
            <Phone className="h-4 w-4 text-brand-600" aria-hidden /> {site.phone}
          </a>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-brand-600" aria-hidden /> {t("hoursLine")}
          </span>
        </p>
      </div>
    </footer>
  );
}
