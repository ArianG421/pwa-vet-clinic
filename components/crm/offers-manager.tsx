"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { ImagePlus, Loader2, Lock, Pencil, Plus, Sparkles, Trash2, X } from "lucide-react";
import { PawLoader } from "@/components/paw-loader";
import {
  deleteOffer,
  getCrmOffers,
  removeOfferImage,
  saveOffer,
  uploadOfferImage,
  type CrmOffersData,
  type OfferInput,
} from "@/lib/server/actions/offers";
import { clinicToday, monthRange, offerImageUrl, offerStatus, type OfferKind, type OfferRow, type OfferStatus } from "@/lib/offers";
import { supabaseUrl } from "@/lib/supabase/config";

type Draft = { id: string | null; values: OfferInput; imagePath: string | null };

const STATUS_STYLE: Record<OfferStatus, string> = {
  draft: "bg-surface-muted text-ink-muted",
  scheduled: "bg-accent-50 text-accent-700",
  active: "bg-brand-700 text-white",
  ended: "bg-surface-muted text-ink-muted line-through",
};

function nextMonthStart(today: string) {
  const { ends_on } = monthRange(today);
  const d = new Date(`${ends_on}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function emptyDraft(kind: OfferKind): Draft {
  return {
    id: null,
    imagePath: null,
    values: {
      kind,
      title_sv: "",
      title_en: "",
      body_sv: "",
      body_en: "",
      terms_sv: "",
      terms_en: "",
      badge_sv: "",
      badge_en: "",
      service_id: "",
      ...monthRange(clinicToday()),
      members_only: false,
      published: false,
    },
  };
}

function draftFrom(offer: OfferRow): Draft {
  return {
    id: offer.id,
    imagePath: offer.image_path,
    values: {
      kind: offer.kind,
      title_sv: offer.title_sv,
      // An English title equal to the Swedish one was filled in by the
      // server as a fallback; show it as empty again.
      title_en: offer.title_en === offer.title_sv ? "" : offer.title_en,
      body_sv: offer.body_sv,
      body_en: offer.body_en,
      terms_sv: offer.terms_sv ?? "",
      terms_en: offer.terms_en ?? "",
      badge_sv: offer.badge_sv ?? "",
      badge_en: offer.badge_en ?? "",
      service_id: offer.service_id ?? "",
      starts_on: offer.starts_on,
      ends_on: offer.ends_on,
      members_only: offer.members_only,
      published: offer.published,
    },
  };
}

const inputClass =
  "mt-1 w-full rounded-xl border border-black/10 bg-surface px-3 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none";
const labelClass = "block text-xs font-semibold text-ink-muted";

export function OffersManager() {
  const t = useTranslations("crm.offers");
  const tf = useTranslations("crm.offers.form");
  const [data, setData] = useState<CrmOffersData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLFormElement>(null);
  const today = clinicToday();

  const apply = useCallback((result: Awaited<ReturnType<typeof getCrmOffers>>) => {
    if (result.error !== null) setError(result.error);
    else setData(result.data);
  }, []);

  const reload = useCallback(async () => {
    const result = await getCrmOffers();
    apply(result);
    return result;
  }, [apply]);

  // Fetch on mount. The flag drops a response that arrives after unmount.
  useEffect(() => {
    let active = true;
    getCrmOffers().then((result) => {
      if (active) apply(result);
    });
    return () => {
      active = false;
    };
  }, [apply]);

  function open(next: Draft) {
    setDraft(next);
    setError(null);
    setNotice(null);
    requestAnimationFrame(() => editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function set<K extends keyof OfferInput>(key: K, value: OfferInput[K]) {
    setDraft((d) => (d ? { ...d, values: { ...d.values, [key]: value } } : d));
  }

  const v = draft?.values;
  const datesInvalid = !!v && v.ends_on < v.starts_on;
  const overlaps =
    !!v &&
    v.kind === "monthly_deal" &&
    v.published &&
    (data?.offers ?? []).some(
      (o) =>
        o.id !== draft?.id &&
        o.kind === "monthly_deal" &&
        o.published &&
        o.starts_on <= v.ends_on &&
        o.ends_on >= v.starts_on
    );

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!draft || datesInvalid) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const result = await saveOffer(draft.id, draft.values);
    if (result.error !== null) {
      setError(result.error);
    } else {
      setDraft({ ...draft, id: result.data });
      setNotice(tf("saved"));
      await reload();
    }
    setBusy(false);
  }

  async function handleImage(file: File | undefined) {
    if (!draft?.id || !file) return;
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.set("file", file);
    const result = await uploadOfferImage(draft.id, form);
    if (result.error !== null) setError(result.error);
    else {
      const fresh = await reload();
      const row = fresh.data?.offers.find((o) => o.id === draft.id);
      setDraft((d) => (d ? { ...d, imagePath: row?.image_path ?? null } : d));
    }
    if (fileInput.current) fileInput.current.value = "";
    setBusy(false);
  }

  async function handleRemoveImage() {
    if (!draft?.id) return;
    setBusy(true);
    const result = await removeOfferImage(draft.id);
    if (result.error !== null) setError(result.error);
    else {
      setDraft((d) => (d ? { ...d, imagePath: null } : d));
      await reload();
    }
    setBusy(false);
  }

  async function handleDelete(offer: OfferRow) {
    if (!window.confirm(t("confirmDelete", { title: offer.title_sv }))) return;
    setBusy(true);
    setError(null);
    const result = await deleteOffer(offer.id);
    if (result.error !== null) setError(result.error);
    else {
      if (draft?.id === offer.id) setDraft(null);
      await reload();
    }
    setBusy(false);
  }

  const imageUrl = offerImageUrl(supabaseUrl, draft?.imagePath ?? null);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">{t("eyebrow")}</p>
      <h1 className="mt-1 text-2xl font-semibold text-ink sm:text-3xl">{t("title")}</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-muted">{t("subtitle")}</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => open(emptyDraft("monthly_deal"))}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
        >
          <Sparkles className="h-4 w-4" /> {t("newDeal")}
        </button>
        <button
          type="button"
          onClick={() => open(emptyDraft("offer"))}
          className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-muted"
        >
          <Plus className="h-4 w-4" /> {t("newOffer")}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-4 text-sm text-brand-700">
          {notice}
        </p>
      )}

      {!data ? (
        !error && <PawLoader />
      ) : data.offers.length === 0 ? (
        <p className="mt-6 text-sm text-ink-muted">{t("empty")}</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {data.offers.map((offer) => {
            const status = offerStatus(offer, today);
            return (
              <li key={offer.id} className="rounded-2xl border border-black/5 bg-surface p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`rounded-full px-2.5 py-1 font-semibold ${STATUS_STYLE[status]}`}>
                        {t(`status.${status}`)}
                      </span>
                      <span className="font-medium text-ink-muted">{t(`kind.${offer.kind}`)}</span>
                      {offer.members_only && (
                        <span className="inline-flex items-center gap-1 text-ink-muted">
                          <Lock className="h-3 w-3" /> {t("membersOnly")}
                        </span>
                      )}
                    </p>
                    <p className="mt-2 font-medium text-ink">{offer.title_sv}</p>
                    <p className="text-xs text-ink-muted">
                      {offer.starts_on} – {offer.ends_on}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => open(draftFrom(offer))}
                      className="inline-flex items-center gap-1 rounded-full border border-black/10 px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-muted"
                    >
                      <Pencil className="h-3.5 w-3.5" /> {t("edit")}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(offer)}
                      className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> {t("delete")}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {draft && v && (
        <form
          ref={editorRef}
          onSubmit={handleSave}
          className="mt-10 scroll-mt-24 rounded-2xl border border-black/5 bg-surface p-5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-ink">{draft.id ? tf("titleEdit") : tf("titleNew")}</h2>
            <button
              type="button"
              onClick={() => setDraft(null)}
              aria-label={tf("cancel")}
              className="rounded-full p-1.5 text-ink-muted hover:bg-surface-muted"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              {tf("kind")}
              <select className={inputClass} value={v.kind} onChange={(e) => set("kind", e.target.value as OfferKind)}>
                <option value="monthly_deal">{t("kind.monthly_deal")}</option>
                <option value="offer">{t("kind.offer")}</option>
              </select>
            </label>
            <label className={labelClass}>
              {tf("service")}
              <select className={inputClass} value={v.service_id} onChange={(e) => set("service_id", e.target.value)}>
                <option value="">{tf("noService")}</option>
                {(data?.services ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {(["sv", "en"] as const).map((lang) => (
              <fieldset key={lang} className="space-y-3">
                <legend className="text-sm font-semibold text-ink">{lang === "sv" ? tf("swedish") : tf("english")}</legend>
                <label className={labelClass}>
                  {tf("title")}
                  <input
                    className={inputClass}
                    value={v[`title_${lang}`]}
                    onChange={(e) => set(`title_${lang}`, e.target.value)}
                    maxLength={120}
                    required={lang === "sv"}
                  />
                </label>
                <label className={labelClass}>
                  {tf("body")}
                  <textarea
                    className={`${inputClass} min-h-28`}
                    value={v[`body_${lang}`]}
                    onChange={(e) => set(`body_${lang}`, e.target.value)}
                    maxLength={2000}
                  />
                </label>
                <label className={labelClass}>
                  {tf("terms")}
                  <textarea
                    className={`${inputClass} min-h-16`}
                    value={v[`terms_${lang}`] ?? ""}
                    onChange={(e) => set(`terms_${lang}`, e.target.value)}
                    maxLength={1000}
                  />
                </label>
                <label className={labelClass}>
                  {tf("badge")}
                  <input
                    className={inputClass}
                    value={v[`badge_${lang}`] ?? ""}
                    onChange={(e) => set(`badge_${lang}`, e.target.value)}
                    maxLength={30}
                  />
                </label>
              </fieldset>
            ))}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              {tf("startsOn")}
              <input type="date" className={inputClass} value={v.starts_on} onChange={(e) => set("starts_on", e.target.value)} required />
            </label>
            <label className={labelClass}>
              {tf("endsOn")}
              <input type="date" className={inputClass} value={v.ends_on} onChange={(e) => set("ends_on", e.target.value)} required />
            </label>
          </div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => setDraft((d) => (d ? { ...d, values: { ...d.values, ...monthRange(today) } } : d))}
              className="rounded-full border border-black/10 px-3 py-1 font-medium text-ink hover:bg-surface-muted"
            >
              {tf("thisMonth")}
            </button>
            <button
              type="button"
              onClick={() =>
                setDraft((d) => (d ? { ...d, values: { ...d.values, ...monthRange(nextMonthStart(today)) } } : d))
              }
              className="rounded-full border border-black/10 px-3 py-1 font-medium text-ink hover:bg-surface-muted"
            >
              {tf("nextMonth")}
            </button>
          </div>
          {datesInvalid && <p className="mt-2 text-sm text-red-600">{tf("invalidDates")}</p>}

          <div className="mt-6 space-y-2 text-sm text-ink">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={v.members_only} onChange={(e) => set("members_only", e.target.checked)} />
              {tf("membersOnly")}
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={v.published} onChange={(e) => set("published", e.target.checked)} />
              {tf("published")}
            </label>
          </div>
          {overlaps && <p className="mt-2 text-sm text-accent-700">{tf("overlapWarning")}</p>}

          <div className="mt-6 border-t border-black/5 pt-4">
            <p className="text-sm font-semibold text-ink">{tf("image")}</p>
            <p className="text-xs text-ink-muted">{tf("imageHint")}</p>
            {imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- public Supabase image, see OfferCard
              <img src={imageUrl} alt="" className="mt-3 h-40 w-full max-w-sm rounded-xl object-cover" />
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleImage(e.target.files?.[0])}
              />
              <button
                type="button"
                disabled={!draft.id || busy}
                onClick={() => fileInput.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-muted disabled:opacity-60"
              >
                <ImagePlus className="h-4 w-4" /> {tf("uploadImage")}
              </button>
              {draft.imagePath && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRemoveImage}
                  className="rounded-full border border-black/10 px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-muted disabled:opacity-60"
                >
                  {tf("removeImage")}
                </button>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={busy || datesInvalid}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {busy ? tf("saving") : tf("save")}
            </button>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="rounded-full border border-black/10 px-5 py-2.5 text-sm font-semibold text-ink hover:bg-surface-muted"
            >
              {tf("cancel")}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
