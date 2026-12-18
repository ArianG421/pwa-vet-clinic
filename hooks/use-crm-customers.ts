"use client";

import { useCallback, useEffect, useState } from "react";
import { getCrmCustomers } from "@/lib/server/actions/crm";
import type { CustomerActivity } from "@/lib/crm-activity";

export function useCrmCustomers() {
  const [customers, setCustomers] = useState<CustomerActivity[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback((result: Awaited<ReturnType<typeof getCrmCustomers>>) => {
    if (result.error !== null) setError(result.error);
    else setCustomers(result.data);
  }, []);

  const load = useCallback(async () => apply(await getCrmCustomers()), [apply]);

  // Fetch on mount. The flag drops a response that arrives after unmount.
  useEffect(() => {
    let active = true;
    getCrmCustomers().then((result) => {
      if (active) apply(result);
    });
    return () => {
      active = false;
    };
  }, [apply]);

  return { customers, loaded: customers !== null, error, reload: load };
}
