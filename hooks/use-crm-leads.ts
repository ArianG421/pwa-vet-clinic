"use client";

import { useCallback, useEffect, useState } from "react";
import { getCrmLeads, setLeadStatus as setLeadStatusAction } from "@/lib/server/actions/crm";
import type { Lead } from "@/lib/crm-leads";
import type { CrmEmailRow, LeadStatus } from "@/lib/supabase/types";

export type { Lead, LeadSource } from "@/lib/crm-leads";

export function useCrmLeads() {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [emailLog, setEmailLog] = useState<CrmEmailRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback((result: Awaited<ReturnType<typeof getCrmLeads>>) => {
    if (result.error !== null) {
      setError(result.error);
      return;
    }
    setLeads(result.data.leads);
    setEmailLog(result.data.emailLog);
  }, []);

  const load = useCallback(async () => apply(await getCrmLeads()), [apply]);

  // Fetch on mount. The flag drops a response that arrives after unmount.
  useEffect(() => {
    let active = true;
    getCrmLeads().then((result) => {
      if (active) apply(result);
    });
    return () => {
      active = false;
    };
  }, [apply]);

  const setLeadStatus = useCallback(
    async (lead: Lead, status: LeadStatus) => {
      const { error: actionError } = await setLeadStatusAction(lead.source, lead.id, status);
      if (actionError) return { error: actionError };
      await load();
      return { error: null };
    },
    [load]
  );

  const sendEmail = useCallback(
    async (lead: Lead, subject: string, body: string) => {
      const res = await fetch("/api/crm/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: lead.email,
          toName: lead.name,
          subject,
          body,
          profileId: lead.profileId,
          contactMessageId: lead.contactMessageId,
        }),
      });
      const json = await res.json().catch(() => ({ error: "Unexpected response from the server." }));
      await load();
      if (!res.ok) return { error: (json.error as string) ?? "Send failed." };
      return { error: null };
    },
    [load]
  );

  const emailsFor = useCallback(
    (lead: Lead) =>
      emailLog.filter(
        (e) =>
          (lead.profileId && e.profile_id === lead.profileId) ||
          (lead.contactMessageId && e.contact_message_id === lead.contactMessageId)
      ),
    [emailLog]
  );

  return { leads, loaded: leads !== null, error, setLeadStatus, sendEmail, emailsFor, reload: load };
}
