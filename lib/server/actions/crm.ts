"use server";

// Staff CRM: every read and write the CRM makes. Each action re-checks that
// the caller is staff on the server; proxy.ts hiding /crm from customers is
// not a security boundary on its own.

import { z } from "zod";
import { requireStaff } from "@/lib/server/auth";
import { logAudit } from "@/lib/server/audit";
import { must, runAction, type ActionResult } from "@/lib/server/action-result";
import { computeCustomerActivity, type CustomerActivity } from "@/lib/crm-activity";
import { buildLeads, type Lead } from "@/lib/crm-leads";
import { revalidatePath, updateTag } from "next/cache";
import { ASSISTANT_INDEX_TAG } from "@/lib/data/assistant-index";
import { SERVICE_PRICES_TAG } from "@/lib/data/service-prices";
import { signPaths } from "@/lib/server/storage";
import type {
  ContactMessageRow,
  CrmEmailRow,
  LeadStatus,
  Pet,
  Profile,
  ServiceCategoryRow,
  ServiceRow,
} from "@/lib/supabase/types";

const id = z.string().uuid();
const price = z.number().finite().min(0).max(1_000_000);

// Customers and leads ---------------------------------------------------------

async function loadCustomerData(action: string) {
  const { supabase } = await requireStaff();
  const [profiles, appointments, subscriptions] = await Promise.all([
    supabase.from("profiles").select("*").eq("role", "client"),
    supabase.from("appointments").select("owner_id, requested_at"),
    supabase.from("subscriptions").select("owner_id, status"),
  ]);
  const profileRows = must(action, profiles) as Profile[];
  const avatarUrls = await signPaths(supabase, "avatars", profileRows.map((p) => p.avatar_path));
  return {
    supabase,
    profiles: profileRows.map((p) => ({ ...p, avatar_url: p.avatar_path ? (avatarUrls.get(p.avatar_path) ?? null) : null })),
    appointments: must(action, appointments) as { owner_id: string; requested_at: string }[],
    subscriptions: must(action, subscriptions) as { owner_id: string; status: string }[],
  };
}

export async function getCrmCustomers(): Promise<ActionResult<CustomerActivity[]>> {
  return runAction("getCrmCustomers", async () => {
    const { profiles, appointments, subscriptions } = await loadCustomerData("getCrmCustomers");
    return computeCustomerActivity(profiles, appointments, subscriptions);
  });
}

export type LeadsData = { leads: Lead[]; emailLog: CrmEmailRow[] };

export async function getCrmLeads(): Promise<ActionResult<LeadsData>> {
  return runAction("getCrmLeads", async () => {
    const { supabase, profiles, appointments, subscriptions } = await loadCustomerData("getCrmLeads");
    const [messages, emails] = await Promise.all([
      supabase.from("contact_messages").select("*").order("created_at", { ascending: false }),
      supabase.from("crm_emails").select("*").order("created_at", { ascending: false }),
    ]);
    return {
      leads: buildLeads(profiles, appointments, subscriptions, must("getCrmLeads", messages) as ContactMessageRow[]),
      emailLog: must("getCrmLeads", emails) as CrmEmailRow[],
    };
  });
}

const leadStatusInput = z.object({
  source: z.enum(["customer", "inquiry"]),
  id,
  status: z.enum(["none", "contacted", "converted", "dismissed"] satisfies [LeadStatus, ...LeadStatus[]]),
});

export async function setLeadStatus(source: Lead["source"], leadId: string, status: LeadStatus): Promise<ActionResult<null>> {
  return runAction("setLeadStatus", async () => {
    const ctx = await requireStaff();
    const input = leadStatusInput.parse({ source, id: leadId, status });
    const table = input.source === "customer" ? "profiles" : "contact_messages";
    must("setLeadStatus", await ctx.supabase.from(table).update({ lead_status: input.status }).eq("id", input.id));
    await logAudit(ctx, "lead.status", { type: input.source === "customer" ? "profile" : "contact_message", id: input.id }, {
      status: input.status,
    });
    return null;
  });
}

export async function getCustomerPets(ownerId: string): Promise<ActionResult<Pet[]>> {
  return runAction("getCustomerPets", async () => {
    const ctx = await requireStaff();
    const { supabase } = ctx;
    const owner = id.parse(ownerId);
    const pets = must(
      "getCustomerPets",
      await supabase.from("pets").select("*").eq("owner_id", owner).order("created_at", { ascending: true })
    ) as Pet[];
    // Opening a customer's profile is logged: it shows personal data.
    await logAudit(ctx, "customer.view", { type: "profile", id: owner });
    const urls = await signPaths(supabase, "pet-photos", pets.map((p) => p.photo_path));
    return pets.map((p) => ({ ...p, photo_url: p.photo_path ? (urls.get(p.photo_path) ?? null) : null }));
  });
}

// Pricing ---------------------------------------------------------------------

export type PricingData = {
  categories: ServiceCategoryRow[];
  services: ServiceRow[];
};

export async function getCrmPricing(): Promise<ActionResult<PricingData>> {
  return runAction("getCrmPricing", async () => {
    const { supabase } = await requireStaff();
    const [categories, services] = await Promise.all([
      supabase.from("service_categories").select("*").order("sort_order"),
      supabase.from("services").select("*"),
    ]);
    return {
      categories: must("getCrmPricing", categories) as ServiceCategoryRow[],
      services: must("getCrmPricing", services) as ServiceRow[],
    };
  });
}

const servicePriceInput = z
  .object({ id, priceFrom: price, priceTo: price })
  .refine((p) => p.priceTo >= p.priceFrom, { message: "priceTo must be >= priceFrom" });

export async function updateServicePrice(serviceId: string, priceFrom: number, priceTo: number): Promise<ActionResult<null>> {
  return runAction("updateServicePrice", async () => {
    const ctx = await requireStaff();
    const input = servicePriceInput.parse({ id: serviceId, priceFrom, priceTo });
    const before = must(
      "updateServicePrice",
      await ctx.supabase.from("services").select("name, price_from, price_to").eq("id", input.id).single()
    ) as { name: string; price_from: number | null; price_to: number | null };
    must(
      "updateServicePrice",
      await ctx.supabase.from("services").update({ price_from: input.priceFrom, price_to: input.priceTo }).eq("id", input.id)
    );
    await logAudit(ctx, "price.update", { type: "service", id: input.id }, {
      service: before.name,
      from_before: before.price_from,
      to_before: before.price_to,
      from_after: input.priceFrom,
      to_after: input.priceTo,
    });
    // The AI assistant and the service pages show prices; drop their cached
    // copies so the new price shows on the next visit.
    updateTag(ASSISTANT_INDEX_TAG);
    updateTag(SERVICE_PRICES_TAG);
    revalidatePath("/[locale]/(marketing)/services/[category]", "page");
    return null;
  });
}
