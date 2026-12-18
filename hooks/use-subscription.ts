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

  const load = useCallback(async () => {
    const result = await getMySubscription();
    if (result.error !== null) {
      setError(result.error);
      setSubscription(null);
      return;
    }
    setTiers(result.data.tiers);
    setSubscription(result.data.subscription);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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
