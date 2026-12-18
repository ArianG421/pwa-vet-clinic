import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getTeamByTier, type TeamMemberText } from "@/lib/data/team";
import { PageBanner } from "@/components/site/page-banner";
import { Eyebrow, PawIcon } from "@/components/site/paw-icon";
import { Link } from "@/lib/i18n/navigation";
import { staffPhotoSrc } from "@/lib/site-images";
import { routing } from "@/lib/i18n/routing";
import { pageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  const tSeo = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata({ path: "/team", locale, title: tSeo("team"), description: t("teamBody") });
}

// "Våra medarbetare": portraits in a grid with names and titles in spaced
// capitals, as on the clinic's staff page, grouped by profession.
export default async function TeamPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const team = getTeamByTier((key) => t(`team.${key}`));
  const groups: [string, TeamMemberText[]][] = [
    [t("team.groups.vets"), team.vets],
    [t("team.groups.nurses"), team.nurses],
    [t("team.groups.care"), team.care],
    [t("team.groups.operations"), team.operations],
  ];

  return (
    <>
      <PageBanner name="bridge" />
      <div className="site-container py-14 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow className="justify-center">{t("eyebrow")}</Eyebrow>
          <h1 className="heading-xl mt-4">{t("teamHeading")}</h1>
          <p className="mt-5 leading-relaxed text-ink-muted">{t("teamBody")}</p>
        </div>

        {groups.map(([heading, members]) => (
          <section key={heading} className="mt-16" aria-labelledby={`team-${heading}`}>
            <h2 id={`team-${heading}`} className="text-center font-heading text-2xl font-bold text-ink">
              {heading}
            </h2>
            <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
              {members.map((member) => (
                <TeamCard key={member.slug} member={member} />
              ))}
            </ul>
          </section>
        ))}

        <div className="mt-20 flex flex-col items-center gap-4 text-center">
          <p className="text-ink-muted">{t("teamCta")}</p>
          <Link href="/book" className="btn btn-primary">{t("teamBook")}</Link>
        </div>
      </div>
    </>
  );
}

function TeamCard({ member }: { member: TeamMemberText }) {
  const photo = staffPhotoSrc(member.slug);
  return (
    <li className="text-center">
      <div className="relative mx-auto flex aspect-square w-full max-w-[15rem] items-end justify-center overflow-hidden">
        {photo ? (
          <Image src={photo} alt={member.name} fill sizes="(min-width: 1024px) 240px, 45vw" className="object-contain object-bottom" />
        ) : (
          <span className="flex h-full w-full items-center justify-center rounded-full bg-beige text-accent-400" aria-hidden>
            <PawIcon className="h-14 w-14" />
          </span>
        )}
      </div>
      <p className="mt-4 text-[0.8125rem] font-bold uppercase tracking-[0.14em] text-ink">{member.name}</p>
      <p className="mt-1 text-[0.75rem] uppercase tracking-[0.12em] text-ink-muted">{member.role}</p>
    </li>
  );
}
