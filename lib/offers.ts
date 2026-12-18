// Offers and the deal of the month (supabase/add-offers.sql). Pure helpers,
// shared by server pages, server actions and client components.

export type OfferKind = "monthly_deal" | "offer";

export type OfferRow = {
  id: string;
  kind: OfferKind;
  title_sv: string;
  title_en: string;
  body_sv: string;
  body_en: string;
  terms_sv: string | null;
  terms_en: string | null;
  badge_sv: string | null;
  badge_en: string | null;
  service_id: string | null;
  image_path: string | null;
  starts_on: string;
  ends_on: string;
  members_only: boolean;
  published: boolean;
  created_at: string;
  updated_at: string;
  // Present when the query embeds the linked service.
  services?: { slug: string | null } | null;
};

export type OfferStatus = "draft" | "scheduled" | "active" | "ended";

// The clinic's date (YYYY-MM-DD) in Sweden, matching public.clinic_today().
export function clinicToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Stockholm",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function offerStatus(offer: Pick<OfferRow, "published" | "starts_on" | "ends_on">, today: string): OfferStatus {
  if (!offer.published) return "draft";
  if (today < offer.starts_on) return "scheduled";
  if (today > offer.ends_on) return "ended";
  return "active";
}

export type LocalizedOffer = {
  id: string;
  kind: OfferKind;
  title: string;
  body: string;
  terms: string | null;
  badge: string | null;
  serviceId: string | null;
  serviceSlug: string | null;
  imageUrl: string | null;
  startsOn: string;
  endsOn: string;
  membersOnly: boolean;
};

// Swedish is the clinic's language: an English field left empty falls back
// to the Swedish text rather than showing nothing.
export function localizeOffer(offer: OfferRow, locale: string, supabaseUrl: string | undefined): LocalizedOffer {
  const en = locale === "en";
  const pick = (sv: string | null, enText: string | null) => (en ? enText?.trim() || sv : sv?.trim() || enText) || null;
  return {
    id: offer.id,
    kind: offer.kind,
    title: pick(offer.title_sv, offer.title_en) ?? "",
    body: pick(offer.body_sv, offer.body_en) ?? "",
    terms: pick(offer.terms_sv, offer.terms_en),
    badge: pick(offer.badge_sv, offer.badge_en),
    serviceId: offer.service_id,
    serviceSlug: offer.services?.slug ?? null,
    imageUrl: offerImageUrl(supabaseUrl, offer.image_path),
    startsOn: offer.starts_on,
    endsOn: offer.ends_on,
    membersOnly: offer.members_only,
  };
}

export function offerImageUrl(supabaseUrl: string | undefined, path: string | null): string | null {
  if (!supabaseUrl || !path) return null;
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/offer-images/${encoded}`;
}

// Running offers in display order: the deal of the month first (the one
// that started most recently, if staff scheduled overlapping deals), then
// other offers ending soonest first.
export function sortRunningOffers<T extends Pick<OfferRow, "kind" | "starts_on" | "ends_on">>(offers: T[]): T[] {
  return [...offers].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "monthly_deal" ? -1 : 1;
    if (a.kind === "monthly_deal") return b.starts_on.localeCompare(a.starts_on);
    return a.ends_on.localeCompare(b.ends_on);
  });
}

export function splitOffers<T extends Pick<OfferRow, "kind" | "starts_on" | "ends_on">>(offers: T[]) {
  const sorted = sortRunningOffers(offers);
  const deal = sorted.find((o) => o.kind === "monthly_deal") ?? null;
  return { deal, others: sorted.filter((o) => o !== deal) };
}

// The 1st to the last day of the month containing `today`, for the editor.
export function monthRange(today: string): { starts_on: string; ends_on: string } {
  const [y, m] = today.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, "0");
  return { starts_on: `${y}-${mm}-01`, ends_on: `${y}-${mm}-${String(last).padStart(2, "0")}` };
}
