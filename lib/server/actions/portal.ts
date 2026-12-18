"use server";

// Customer portal: every read and write a signed-in customer can make.
// Each action is a public POST endpoint, so each one authenticates, validates
// its input and limits itself to the caller's own data, with RLS behind it.

import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { must, runAction, type ActionResult } from "@/lib/server/action-result";
import { detectImageType, MAX_AVATAR_BYTES } from "@/lib/server/images";
import type {
  Appointment,
  Pet,
  PreferredContact,
  Profile,
  ServiceCategoryRow,
  ServiceRow,
  SubscriptionRow,
  SubscriptionTierRow,
} from "@/lib/supabase/types";

const id = z.string().uuid();
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => !Number.isNaN(Date.parse(v)));

// Pets ----------------------------------------------------------------------

const petInput = z.object({
  name: z.string().trim().min(1).max(100),
  species: z.string().trim().min(1).max(50),
  breed: optionalText(100),
  dob: z.union([isoDate, z.literal("")]).transform((v) => v || null),
  notes: optionalText(2000),
});

export type PetInput = z.input<typeof petInput>;

export async function getMyPets(): Promise<ActionResult<Pet[]>> {
  return runAction("getMyPets", async () => {
    const { supabase, user } = await requireUser();
    return must(
      "getMyPets",
      await supabase.from("pets").select("*").eq("owner_id", user.id).order("created_at", { ascending: true })
    ) as Pet[];
  });
}

export async function addPet(input: PetInput): Promise<ActionResult<null>> {
  return runAction("addPet", async () => {
    const { supabase, user } = await requireUser();
    const pet = petInput.parse(input);
    must("addPet", await supabase.from("pets").insert({ ...pet, owner_id: user.id }));
    return null;
  });
}

export async function updatePet(petId: string, input: PetInput): Promise<ActionResult<null>> {
  return runAction("updatePet", async () => {
    const { supabase, user } = await requireUser();
    const pet = petInput.parse(input);
    must("updatePet", await supabase.from("pets").update(pet).eq("id", id.parse(petId)).eq("owner_id", user.id));
    return null;
  });
}

export async function deletePet(petId: string): Promise<ActionResult<null>> {
  return runAction("deletePet", async () => {
    const { supabase, user } = await requireUser();
    must("deletePet", await supabase.from("pets").delete().eq("id", id.parse(petId)).eq("owner_id", user.id));
    return null;
  });
}

// Appointments --------------------------------------------------------------
// Note: this portal booking flow is the local "parallel calendar" that step 6
// of the implementation plan replaces with Provet's own booking.

export type AppointmentsData = {
  appointments: Appointment[];
  categories: ServiceCategoryRow[];
  services: ServiceRow[];
};

export async function getMyAppointments(): Promise<ActionResult<AppointmentsData>> {
  return runAction("getMyAppointments", async () => {
    const { supabase, user } = await requireUser();
    const [appointments, categories, services] = await Promise.all([
      supabase
        .from("appointments")
        .select("*, pets(name), services(name, slug)")
        .eq("owner_id", user.id)
        .order("requested_at", { ascending: false }),
      supabase.from("service_categories").select("*").order("sort_order"),
      supabase.from("services").select("*"),
    ]);
    return {
      appointments: must("getMyAppointments", appointments) as Appointment[],
      categories: must("getMyAppointments", categories) as ServiceCategoryRow[],
      services: must("getMyAppointments", services) as ServiceRow[],
    };
  });
}

const bookingInput = z.object({
  petId: id,
  serviceId: id,
  requestedAt: z.string().datetime({ offset: true }),
});

export async function bookAppointment(petId: string, serviceId: string, requestedAt: string): Promise<ActionResult<null>> {
  return runAction("bookAppointment", async () => {
    const { supabase, user } = await requireUser();
    const booking = bookingInput.parse({ petId, serviceId, requestedAt });
    must(
      "bookAppointment",
      await supabase.from("appointments").insert({
        owner_id: user.id,
        pet_id: booking.petId,
        service_id: booking.serviceId,
        requested_at: booking.requestedAt,
        status: "pending",
      })
    );
    return null;
  });
}

export async function cancelAppointment(appointmentId: string): Promise<ActionResult<null>> {
  return runAction("cancelAppointment", async () => {
    const { supabase, user } = await requireUser();
    must(
      "cancelAppointment",
      await supabase
        .from("appointments")
        .update({ status: "cancelled" })
        .eq("id", id.parse(appointmentId))
        .eq("owner_id", user.id)
    );
    return null;
  });
}

// Profile -------------------------------------------------------------------

const profileInput = z.object({
  full_name: optionalText(200),
  phone: optionalText(50),
  address: optionalText(300),
  emergency_contact_name: optionalText(200),
  emergency_contact_phone: optionalText(50),
  preferred_contact: z.enum(["email", "phone", "sms"] satisfies [PreferredContact, ...PreferredContact[]]),
});

export type ProfileInput = z.input<typeof profileInput>;

export async function getMyProfile(): Promise<ActionResult<Profile | null>> {
  return runAction("getMyProfile", async () => {
    const { supabase, user } = await requireUser();
    return must("getMyProfile", await supabase.from("profiles").select("*").eq("id", user.id).single()) as Profile;
  });
}

export async function updateMyProfile(input: ProfileInput): Promise<ActionResult<null>> {
  return runAction("updateMyProfile", async () => {
    const { supabase, user } = await requireUser();
    must("updateMyProfile", await supabase.from("profiles").update(profileInput.parse(input)).eq("id", user.id));
    return null;
  });
}

export async function uploadMyAvatar(formData: FormData): Promise<ActionResult<null>> {
  return runAction("uploadMyAvatar", async () => {
    const { supabase, user } = await requireUser();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0 || file.size > MAX_AVATAR_BYTES) {
      throw new z.ZodError([]);
    }

    // Trust the file's actual bytes, not its name or the browser's claimed
    // type, and derive the stored extension from what was detected.
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = detectImageType(bytes);
    if (!type) throw new z.ZodError([]);

    const path = `${user.id}/avatar.${type.extension}`;
    must(
      "uploadMyAvatar",
      await supabase.storage
        .from("avatars")
        .upload(path, bytes, { upsert: true, contentType: type.mime, cacheControl: "3600" })
    );

    const { data: publicUrl } = supabase.storage.from("avatars").getPublicUrl(path);
    // Cache-bust: the path is stable, so a re-upload needs a fresh URL.
    must(
      "uploadMyAvatar",
      await supabase
        .from("profiles")
        .update({ avatar_url: `${publicUrl.publicUrl}?t=${Date.now()}` })
        .eq("id", user.id)
    );
    return null;
  });
}

// Subscriptions (demo, phased out in step 4) ---------------------------------

export type SubscriptionData = {
  tiers: SubscriptionTierRow[];
  subscription: SubscriptionRow | null;
};

export async function getMySubscription(): Promise<ActionResult<SubscriptionData>> {
  return runAction("getMySubscription", async () => {
    const { supabase, user } = await requireUser();
    const [tiers, subscription] = await Promise.all([
      supabase.from("subscription_tiers").select("*").order("sort_order"),
      supabase
        .from("subscriptions")
        .select("*, subscription_tiers(*)")
        .eq("owner_id", user.id)
        .eq("status", "active")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
    return {
      tiers: must("getMySubscription", tiers) as SubscriptionTierRow[],
      subscription: (must("getMySubscription", subscription) as SubscriptionRow | null) ?? null,
    };
  });
}

export async function subscribe(tierId: string): Promise<ActionResult<null>> {
  return runAction("subscribe", async () => {
    const { supabase, user } = await requireUser();
    must(
      "subscribe",
      await supabase.from("subscriptions").insert({ owner_id: user.id, tier_id: id.parse(tierId), status: "active" })
    );
    return null;
  });
}

export async function cancelSubscription(subscriptionId: string): Promise<ActionResult<null>> {
  return runAction("cancelSubscription", async () => {
    const { supabase, user } = await requireUser();
    must(
      "cancelSubscription",
      await supabase
        .from("subscriptions")
        .update({ status: "cancelled" })
        .eq("id", id.parse(subscriptionId))
        .eq("owner_id", user.id)
    );
    return null;
  });
}
