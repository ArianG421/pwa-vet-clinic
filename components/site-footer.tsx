import Image from "next/image";
import { InstallAppButton } from "@/components/install-app-button";
import { useTranslations } from "next-intl";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import { site } from "@/lib/site";
import { logoWhite } from "@/lib/site-images";
import { InstagramIcon, FacebookIcon } from "@/components/icons/social-icons";

// Dark footer in three columns, as on the clinic's site: logo and social
// links, page links, and contact details with blue line icons.
export function SiteFooter() {
  const t = useTranslations("footer");
  const tNav = useTranslations("nav");
  const tLegal = useTranslations("legal");

  const links = [
    { href: "/", label: tNav("home") },
    { href: "/services", label: tNav("weOffer") },
    { href: "/offers", label: tNav("offers") },
    { href: "/about", label: tNav("aboutClinic") },
    { href: "/team", label: tNav("team") },
    { href: "/visit", label: tNav("visit") },
    { href: "/shop", label: tNav("shop") },
    { href: "/faq", label: tNav("faq") },
    { href: "/blog", label: tNav("blog") },
    { href: "/contact", label: tNav("contact") },
    { href: "/referral", label: tNav("referral") },
    { href: "/book", label: tNav("onlineBooking") },
  ];

  return (
    <footer className="bg-night text-white/70">
      <div className="site-container grid gap-12 py-16 md:grid-cols-3">
        <div>
          <Link href="/" className="inline-block">
            <Image src={logoWhite.src} alt={site.name} width={139} height={50} className="h-[50px] w-[139px]" />
          </Link>
          <p className="mt-5 max-w-xs text-[0.9375rem] leading-relaxed">{t("tagline")}</p>
          <div className="mt-6 flex gap-2">
            <a
              href={site.social.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Instagram ${t("opensNewTab")}`}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-brand-600"
            >
              <InstagramIcon className="h-4 w-4" />
            </a>
            <a
              href={site.social.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Facebook ${t("opensNewTab")}`}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-brand-600"
            >
              <FacebookIcon className="h-4 w-4" />
            </a>
          </div>
          <div className="empty:hidden mt-6">
            <InstallAppButton tone="dark" />
          </div>
        </div>

        <nav aria-label={t("linksHeading")}>
          <h2 className="font-heading text-lg font-bold text-white">{t("linksHeading")}</h2>
          <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2.5 text-[0.9375rem]">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition-colors hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="font-heading text-lg font-bold text-white">{t("contact")}</h2>
          <ul className="mt-5 space-y-4 text-[0.9375rem]">
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden />
              <span>
                {site.address.line1}, {site.address.line2}
                <br />
                <Link href="/contact#find-us" className="text-white underline underline-offset-2 hover:text-brand-100">
                  {t("findUs")}
                </Link>
              </span>
            </li>
            <li className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden />
              <a href={site.phoneHref} className="-my-1 py-1 hover:text-white">{site.phone}</a>
            </li>
            <li className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden />
              <span>{t("hoursLine")}</span>
            </li>
            <li className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden />
              <a href={`mailto:${site.email}`} className="-my-1 break-all py-1 hover:text-white">{site.email}</a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="site-container flex flex-col items-center gap-3 py-6 text-center text-sm sm:flex-row sm:justify-between sm:text-left">
          <p>{t("copyright", { year: new Date().getFullYear(), siteName: site.name })}</p>
          <nav aria-label={tLegal("footerHeading")}>
            <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1">
              <li><Link href="/privacy" className="hover:text-white">{tLegal("privacy.title")}</Link></li>
              <li><Link href="/cookies" className="hover:text-white">{tLegal("cookies.title")}</Link></li>
              <li><Link href="/terms" className="hover:text-white">{tLegal("terms.title")}</Link></li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
