import { useTranslations } from "next-intl";
import { ArrowUpRight } from "lucide-react";
import { InstagramIcon, FacebookIcon } from "@/components/icons/social-icons";
import { site } from "@/lib/site";

// Static cards that link to the clinic's Instagram and Facebook. They take
// the place of the clinic's Instagram feed: a live feed or embed would load
// Meta's scripts and cookies on every page view and need a consent banner
// (plan §9, cookies option A). Nothing is loaded from Meta until a click.
export function SocialPreviews() {
  const t = useTranslations("footer");
  const cards = [
    { href: site.social.instagram, Icon: InstagramIcon, name: "Instagram", handle: site.social.instagramHandle, body: t("social.instagram") },
    { href: site.social.facebook, Icon: FacebookIcon, name: "Facebook", handle: site.social.facebookHandle, body: t("social.facebook") },
  ];

  return (
    <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      {cards.map(({ href, Icon, name, handle, body }) => (
        <li key={name}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="group bg-card-pattern flex h-full items-start gap-5 rounded-3xl p-6 transition-shadow hover:shadow-[0_18px_40px_-18px_rgba(45,46,51,0.35)] sm:p-8"
          >
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-brand-700 shadow-sm">
              <Icon className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1 font-heading text-xl font-bold text-ink">
                {name} <ArrowUpRight className="h-4 w-4 text-ink-muted group-hover:text-brand-700" aria-hidden />
              </span>
              <span className="block truncate text-sm text-ink-muted">{handle}</span>
              <span className="mt-2 block text-ink-muted">{body}</span>
              <span className="sr-only">{t("social.opensNewTab")}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
