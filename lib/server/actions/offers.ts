"use server";

// Staff editor for offers and the deal of the month. Every action checks
// for an MFA-verified staff session on the server, and RLS on public.offers
// and the offer-images bucket enforces the same rule in the database.

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireStaff } from "@/lib/server/auth";
import { logAudit } from "@/lib/server/audit";
import { must, runAction, type ActionResult } from "@/lib/server/action-result";
import { readImageUpload } from "@/lib/server/storage";
import { updateTag } from "next/cache";
import { ASSISTANT_INDEX_TAG } from "@/lib/data/assistant-index";
import type { OfferRow } from "@/lib/offers";
import type { ServiceRow } from "@/lib/supabase/types";

const id = z.string().uuid();
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => !Number.isNaN(Date.parse(v)));
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

const offerInput = z
  .object({
    kind: z.enum(["monthly_deal", "offer"]),
    title_sv: z.string().trim().min(1).max(120),
    title_en: z.string().trim().max(120),
    body_sv: z.string().trim().max(2000),
    body_en: z.string().trim().max(2000),
    terms_sv: optionalText(1000),
    terms_en: optionalText(1000),
    badge_sv: optionalText(30),
    badge_en: optionalText(30),
    service_id: z.union([id, z.literal("")]).transform((v) => v || null),
    starts_on: isoDate,
    ends_on: isoDate,
    members_only: z.boolean(),
    published: z.boolean(),
  })
  .refine((o) => o.ends_on >= o.starts_on, { message: "ends_on must be on or after starts_on", path: ["ends_on"] })
  // The English title may be left empty; the Swedish one is shown instead.
  .transform((o) => ({ ...o, title_en: o.title_en || o.title_sv }));

export type OfferInput = z.input<typeof offerInput>;

export type CrmOffersData = {
  offers: OfferRow[];
  services: Pick<ServiceRow, "id" | "name" | "slug">[];
};

export async function getCrmOffers(): Promise<ActionResult<CrmOffersData>> {
  return runAction("getCrmOffers", async () => {
    const { supabase } = await requireStaff();
    const [offers, services] = await Promise.all([
      supabase.from("offers").select("*").order("starts_on", { ascending: false }),
      supabase.from("services").select("id, name, slug").order("name"),
    ]);
    return {
      offers: must("getCrmOffers", offers) as OfferRow[],
      services: must("getCrmOffers", services) as CrmOffersData["services"],
    };
  });
}

// Creates an offer when offerId is null, otherwise updates it. Returns the id.
export async function saveOffer(offerId: string | null, input: OfferInput): Promise<ActionResult<string>> {
  return runAction("saveOffer", async () => {
    const ctx = await requireStaff();
    const { supabase } = ctx;
    const values = offerInput.parse(input);
    let savedId: string;
    if (offerId === null) {
      const row = must("saveOffer", await supabase.from("offers").insert(values).select("id").single()) as { id: string };
      savedId = row.id;
    } else {
      savedId = id.parse(offerId);
      must("saveOffer", await supabase.from("offers").update(values).eq("id", savedId).select("id").single());
    }
    updateTag(ASSISTANT_INDEX_TAG);
    await logAudit(ctx, offerId === null ? "offer.create" : "offer.update", { type: "offer", id: savedId }, {
      title: values.title_sv,
      published: values.published,
    });
    return savedId;
  });
}

async function currentImagePath(supabase: Awaited<ReturnType<typeof requireStaff>>["supabase"], offerId: string) {
  const row = must(
    "offerImage",
    await supabase.from("offers").select("image_path").eq("id", offerId).single()
  ) as { image_path: string | null };
  return row.image_path;
}

export async function deleteOffer(offerId: string): Promise<ActionResult<null>> {
  return runAction("deleteOffer", async () => {
    const ctx = await requireStaff();
    const { supabase } = ctx;
    const target = id.parse(offerId);
    const imagePath = await currentImagePath(supabase, target);
    must("deleteOffer", await supabase.from("offers").delete().eq("id", target));
    if (imagePath) await supabase.storage.from("offer-images").remove([imagePath]);
    updateTag(ASSISTANT_INDEX_TAG);
    await logAudit(ctx, "offer.delete", { type: "offer", id: target });
    return null;
  });
}

export async function uploadOfferImage(offerId: string, formData: FormData): Promise<ActionResult<null>> {
  return runAction("uploadOfferImage", async () => {
    const ctx = await requireStaff();
    const { supabase } = ctx;
    const target = id.parse(offerId);
    const { bytes, type } = await readImageUpload(formData);
    const oldPath = await currentImagePath(supabase, target);

    // A new name per upload: the bucket is public and cached, so replacing
    // a file under the same name could keep showing the old image.
    const path = `${target}/${randomUUID()}.${type.extension}`;
    must(
      "uploadOfferImage",
      await supabase.storage.from("offer-images").upload(path, bytes, { contentType: type.mime })
    );
    must("uploadOfferImage", await supabase.from("offers").update({ image_path: path }).eq("id", target));
    if (oldPath) await supabase.storage.from("offer-images").remove([oldPath]);
    await logAudit(ctx, "offer.image", { type: "offer", id: target }, { change: "uploaded" });
    return null;
  });
}

export async function removeOfferImage(offerId: string): Promise<ActionResult<null>> {
  return runAction("removeOfferImage", async () => {
    const ctx = await requireStaff();
    const { supabase } = ctx;
    const target = id.parse(offerId);
    const oldPath = await currentImagePath(supabase, target);
    must("removeOfferImage", await supabase.from("offers").update({ image_path: null }).eq("id", target));
    if (oldPath) await supabase.storage.from("offer-images").remove([oldPath]);
    await logAudit(ctx, "offer.image", { type: "offer", id: target }, { change: "removed" });
    return null;
  });
}
