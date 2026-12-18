"use server";

// Staff CRM: every read and write the CRM makes. Each action re-checks that
// the caller is staff on the server; proxy.ts hiding /crm from customers is
// not a security boundary on its own.

import { z } from "zod";
import { requireStaff } from "@/lib/server/auth";
import { must, runAction, type ActionResult } from "@/lib/server/action-result";
import { computeCustomerActivity, type CustomerActivity } from "@/lib/crm-activity";
import { buildLeads, type Lead } from "@/lib/crm-leads";
import { invalidateAssistantIndex } from "@/lib/data/assistant-index";
import { signPaths } from "@/lib/server/storage";
import type {
  ContactMessageRow,
  CrmEmailRow,
  LeadStatus,
  Pet,
  Profile,
  ServiceCategoryRow,
  ServiceRow,
  SubscriptionTierRow,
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
    const { supabase } = await requireStaff();
    const input = leadStatusInput.parse({ source, id: leadId, status });
    const table = input.source === "customer" ? "profiles" : "contact_messages";
    must("setLeadStatus", await supabase.from(table).update({ lead_status: input.status }).eq("id", input.id));
    return null;
  });
}

export async function getCustomerPets(ownerId: string): Promise<ActionResult<Pet[]>> {
  return runAction("getCustomerPets", async () => {
    const { supabase } = await requireStaff();
    const pets = must(
      "getCustomerPets",
      await supabase.from("pets").select("*").eq("owner_id", id.parse(ownerId)).order("created_at", { ascending: true })
    ) as Pet[];
    const urls = await signPaths(supabase, "pet-photos", pets.map((p) => p.photo_path));
    return pets.map((p) => ({ ...p, photo_url: p.photo_path ? (urls.get(p.photo_path) ?? null) : null }));
  });
}

// Pricing ---------------------------------------------------------------------

export type PricingData = {
  categories: ServiceCategoryRow[];
  services: ServiceRow[];
  tiers: SubscriptionTierRow[];
};

export async function getCrmPricing(): Promise<ActionResult<PricingData>> {
  return runAction("getCrmPricing", async () => {
    const { supabase } = await requireStaff();
    const [categories, services, tiers] = await Promise.all([
      supabase.from("service_categories").select("*").order("sort_order"),
      supabase.from("services").select("*"),
      supabase.from("subscription_tiers").select("*").order("sort_order"),
    ]);
    return {
      categories: must("getCrmPricing", categories) as ServiceCategoryRow[],
      services: must("getCrmPricing", services) as ServiceRow[],
      tiers: must("getCrmPricing", tiers) as SubscriptionTierRow[],
    };
  });
}

const servicePriceInput = z
  .object({ id, priceFrom: price, priceTo: price })
  .refine((p) => p.priceTo >= p.priceFrom, { message: "priceTo must be >= priceFrom" });

export async function updateServicePrice(serviceId: string, priceFrom: number, priceTo: number): Promise<ActionResult<null>> {
  return runAction("updateServicePrice", async () => {
    const { supabase } = await requireStaff();
    const input = servicePriceInput.parse({ id: serviceId, priceFrom, priceTo });
    must(
      "updateServicePrice",
      await supabase.from("services").update({ price_from: input.priceFrom, price_to: input.priceTo }).eq("id", input.id)
    );
    // The AI assistant quotes prices; drop its cached copy.
    invalidateAssistantIndex();
    return null;
  });
}

export async function updateTierPrice(tierId: string, priceMonthly: number): Promise<ActionResult<null>> {
  return runAction("updateTierPrice", async () => {
    const { supabase } = await requireStaff();
    const input = z.object({ id, priceMonthly: price }).parse({ id: tierId, priceMonthly });
    must(
      "updateTierPrice",
      await supabase.from("subscription_tiers").update({ price_monthly: input.priceMonthly }).eq("id", input.id)
    );
    invalidateAssistantIndex();
    return null;
  });
}
