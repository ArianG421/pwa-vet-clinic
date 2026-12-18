"use client";

import { useCallback, useEffect, useState } from "react";
import {
  cancelSubscription as cancelSubscriptionAction,
  getMySubscription,
  subscribe as subscribeAction,
} from "@/lib/server/actions/portal";
import type { SubscriptionRow, SubscriptionTierRow } from "@/lib/supabase/types";

export function useSubscription() {
  const [tiers, setTiers] = useState<SubscriptionTierRow[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionRow | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback((result: Awaited<ReturnType<typeof getMySubscription>>) => {
    if (result.error !== null) {
      setError(result.error);
      setSubscription(null);
      return;
    }
    setTiers(result.data.tiers);
    setSubscription(result.data.subscription);
  }, []);

  const load = useCallback(async () => apply(await getMySubscription()), [apply]);

  // Fetch on mount. The flag drops a response that arrives after unmount.
  useEffect(() => {
    let active = true;
    getMySubscription().then((result) => {
      if (active) apply(result);
    });
    return () => {
      active = false;
    };
  }, [apply]);

  const subscribe = useCallback(
    async (tierId: string) => {
      const { error: actionError } = await subscribeAction(tierId);
      if (actionError) return { error: actionError };
      await load();
      return { error: null };
    },
    [load]
  );

  const cancelSubscription = useCallback(
    async (id: string) => {
      const { error: actionError } = await cancelSubscriptionAction(id);
      if (actionError) return { error: actionError };
      await load();
      return { error: null };
    },
    [load]
  );

  return { tiers, subscription, loaded: subscription !== undefined, error, subscribe, cancelSubscription };
}
