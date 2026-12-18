"use client";

import Image from "next/image";
import { Link } from "@/lib/i18n/navigation";
import { petsIllustration } from "@/lib/site-images";
import { useTranslations } from "next-intl";
import { ArrowRight, CalendarDays, Gift, PawPrint } from "lucide-react";
import { useLoyalty } from "@/hooks/use-loyalty";
import { usePets } from "@/hooks/use-pets";
import { useAppointments } from "@/hooks/use-appointments";
import { getTier } from "@/lib/data/loyalty";
import { PawLoader } from "@/components/paw-loader";
import { useProfile } from "@/hooks/use-profile";
import { Eyebrow } from "@/components/site/paw-icon";

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function PortalDashboard() {
  const t = useTranslations("portal.dashboard");
  const tRewards = useTranslations("portal.rewards");
  const tNav = useTranslations("nav");
  const { loaded: loyaltyLoaded, balance, lifetimePoints } = useLoyalty();
  const { pets, loaded: petsLoaded } = usePets();
  const { appointments, loaded: appointmentsLoaded } = useAppointments();
  const { profile } = useProfile();
  // First name if the profile has one, otherwise the start of the e-mail.
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || profile?.email?.split("@")[0] || null;
  const tier = getTier((key) => tRewards(key), lifetimePoints);

  const nextAppointment = appointments
    ?.filter((a) => (a.status === "pending" || a.status === "confirmed") && new Date(a.requested_at) > new Date())
    .sort((a, b) => new Date(a.requested_at).getTime() - new Date(b.requested_at).getTime())[0];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="bg-card-pattern relative overflow-hidden rounded-[2rem] p-6 shadow-[0_20px_40px_-28px_rgba(45,46,51,0.45)] sm:p-10">
        <div className="relative z-10 max-w-xl">
          <Eyebrow>{t("welcomeBack")}</Eyebrow>
          <h1 className="mt-2 heading-lg">
            {firstName ? t("greeting", { name: firstName }) : t("greetingFallback")}
          </h1>
          <p className="mt-2 text-ink-muted">{t("subtitle")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/book" className="btn btn-primary btn-sm">
              {tNav("onlineBooking")}
            </Link>
            <Link href="/portal/pets" className="btn btn-light btn-sm">
              {t("yourPets")}
            </Link>
          </div>
        </div>
        <Image
          src={petsIllustration.src}
          alt=""
          width={petsIllustration.width}
          height={petsIllustration.height}
          className="pointer-events-none absolute -bottom-2 right-6 hidden w-56 opacity-90 md:block"
        />
      </section>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Link href="/portal/rewards" className="group card p-6 transition-all hover:-translate-y-0.5 hover:shadow-md">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-800">
            <Gift className="h-5 w-5" />
          </span>
          {loyaltyLoaded ? (
            <>
              <p className="mt-3 font-heading text-2xl font-bold text-ink">{balance.toLocaleString()} pts</p>
              <p className="text-xs text-ink-muted">{t("ptsTier", { tier: tier.name })}</p>
            </>
          ) : (
            <div className="mt-3"><PawLoader size="sm" label="" /></div>
          )}
          <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 group-hover:text-brand-800">
            {t("viewRewards")} <ArrowRight className="h-4 w-4" />
          </span>
        </Link>

        <div className="card p-6">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-800">
            <CalendarDays className="h-5 w-5" />
          </span>
          <p className="mt-3 font-heading text-base font-bold text-ink">{t("nextAppointment")}</p>
          {!appointmentsLoaded ? (
            <div className="mt-1"><PawLoader size="sm" label="" /></div>
          ) : nextAppointment ? (
            <p className="mt-1 text-xs text-ink-muted">
              {nextAppointment.services?.name} — {formatDateTime(nextAppointment.requested_at)}
            </p>
          ) : (
            <p className="mt-1 text-xs text-ink-muted">{t("nothingBooked")}</p>
          )}
          <Link href="/portal/appointments" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
            {t("manage")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="card p-6">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-800">
            <PawPrint className="h-5 w-5" />
          </span>
          <p className="mt-3 font-heading text-base font-bold text-ink">{t("yourPets")}</p>
          {!petsLoaded ? (
            <div className="mt-1"><PawLoader size="sm" label="" /></div>
          ) : pets && pets.length > 0 ? (
            <p className="mt-1 text-xs text-ink-muted">{pets.map((p) => p.name).join(" · ")}</p>
          ) : (
            <p className="mt-1 text-xs text-ink-muted">{t("noPetsYet")}</p>
          )}
          <Link href="/portal/pets" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
            {t("viewProfiles")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
