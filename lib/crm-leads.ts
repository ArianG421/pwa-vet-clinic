import { computeCustomerActivity } from "@/lib/crm-activity";
import type { ContactMessageRow, LeadStatus, Profile } from "@/lib/supabase/types";

export type LeadSource = "customer" | "inquiry";

export type Lead = {
  source: LeadSource;
  id: string;
  name: string;
  email: string;
  leadStatus: LeadStatus;
  since: string;
  lastAppointmentAt: string | null;
  profileId: string | null;
  contactMessageId: string | null;
  message: string | null;
};

// A lead stays on the list until staff move it past "contacted". Nothing
// ever writes 'none'/'contacted' to *add* someone here: that happens
// automatically from inactivity or a contact-form submission.
export const WORKING_STATUSES: LeadStatus[] = ["none", "contacted"];

// Inactive customers plus open contact-form inquiries, oldest first.
export function buildLeads(
  profiles: Profile[],
  appointments: { owner_id: string; requested_at: string }[],
  subscriptions: { owner_id: string; status: string }[],
  contactMessages: ContactMessageRow[]
): Lead[] {
  const customerLeads: Lead[] = computeCustomerActivity(profiles, appointments, subscriptions)
    .filter((c) => !c.active && WORKING_STATUSES.includes(c.profile.lead_status))
    .map((c) => ({
      source: "customer",
      id: c.profile.id,
      name: c.profile.full_name ?? c.profile.email ?? c.profile.id,
      email: c.profile.email ?? "",
      leadStatus: c.profile.lead_status,
      since: c.lastAppointmentAt ?? c.profile.created_at,
      lastAppointmentAt: c.lastAppointmentAt,
      profileId: c.profile.id,
      contactMessageId: null,
      message: null,
    }));

  const inquiryLeads: Lead[] = contactMessages
    .filter((m) => WORKING_STATUSES.includes(m.lead_status))
    .map((m) => ({
      source: "inquiry",
      id: m.id,
      name: m.name,
      email: m.email,
      leadStatus: m.lead_status,
      since: m.created_at,
      lastAppointmentAt: null,
      profileId: null,
      contactMessageId: m.id,
      message: m.message,
    }));

  return [...customerLeads, ...inquiryLeads].sort((a, b) => new Date(a.since).getTime() - new Date(b.since).getTime());
}
