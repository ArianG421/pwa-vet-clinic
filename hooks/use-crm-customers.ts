"use client";

import { useCallback, useEffect, useState } from "react";
import { getCrmCustomers } from "@/lib/server/actions/crm";
import type { CustomerActivity } from "@/lib/crm-activity";

export function useCrmCustomers() {
  const [customers, setCustomers] = useState<CustomerActivity[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await getCrmCustomers();
    if (result.error !== null) setError(result.error);
    else setCustomers(result.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { customers, loaded: customers !== null, error, reload: load };
}
