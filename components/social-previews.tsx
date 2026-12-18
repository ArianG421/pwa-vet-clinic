import { useTranslations } from "next-intl";
import { ArrowUpRight } from "lucide-react";
import { InstagramIcon, FacebookIcon } from "@/components/icons/social-icons";
import { site } from "@/lib/site";

// Static cards that link to the clinic's Instagram and Facebook. The live
// embeds they replace loaded Meta's scripts and cookies on every page view,
// which would have needed a consent banner (plan §9, cookies option A).
// Nothing is loaded from Meta until a visitor clicks.
export function SocialPreviews() {
  const t = useTranslations("footer");
  const cards = [
    { href: site.social.instagram, Icon: InstagramIcon, name: "Instagram", handle: site.social.instagramHandle, body: t("social.instagram") },
    { href: site.social.facebook, Icon: FacebookIcon, name: "Facebook", handle: site.social.facebookHandle, body: t("social.facebook") },
  ];

  return (
    <div>
      <p className="text-sm font-semibold text-ink">{t("latestFromSocial")}</p>
      <ul className="mt-3 grid gap-4 sm:grid-cols-2">
        {cards.map(({ href, Icon, name, handle, body }) => (
          <li key={name}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex h-full items-start gap-4 rounded-2xl border border-black/5 bg-surface p-5 shadow-sm transition-shadow hover:shadow-md"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 font-semibold text-ink">
                  {name} <ArrowUpRight className="h-4 w-4 text-ink-muted group-hover:text-brand-700" />
                </span>
                <span className="block truncate text-sm text-ink-muted">{handle}</span>
                <span className="mt-2 block text-sm text-ink-muted">{body}</span>
                <span className="sr-only">{t("social.opensNewTab")}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
