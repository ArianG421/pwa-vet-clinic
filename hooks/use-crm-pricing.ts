"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getCrmPricing,
  updateServicePrice as updateServicePriceAction,
  updateTierPrice as updateTierPriceAction,
} from "@/lib/server/actions/crm";
import type { ServiceCategoryRow, ServiceRow, SubscriptionTierRow } from "@/lib/supabase/types";

export function useCrmPricing() {
  const [categories, setCategories] = useState<ServiceCategoryRow[] | null>(null);
  const [services, setServices] = useState<ServiceRow[] | null>(null);
  const [tiers, setTiers] = useState<SubscriptionTierRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback((result: Awaited<ReturnType<typeof getCrmPricing>>) => {
    if (result.error !== null) {
      setError(result.error);
      return;
    }
    setCategories(result.data.categories);
    setServices(result.data.services);
    setTiers(result.data.tiers);
  }, []);

  const load = useCallback(async () => apply(await getCrmPricing()), [apply]);

  // Fetch on mount. The flag drops a response that arrives after unmount.
  useEffect(() => {
    let active = true;
    getCrmPricing().then((result) => {
      if (active) apply(result);
    });
    return () => {
      active = false;
    };
  }, [apply]);

  // The server action also refreshes the AI assistant's cached prices.
  const updateServicePrice = useCallback(
    async (id: string, priceFrom: number, priceTo: number) => {
      const { error: actionError } = await updateServicePriceAction(id, priceFrom, priceTo);
      if (actionError) return { error: actionError };
      await load();
      return { error: null };
    },
    [load]
  );

  const updateTierPrice = useCallback(
    async (id: string, priceMonthly: number) => {
      const { error: actionError } = await updateTierPriceAction(id, priceMonthly);
      if (actionError) return { error: actionError };
      await load();
      return { error: null };
    },
    [load]
  );

  return {
    categories,
    services,
    tiers,
    loaded: categories !== null && services !== null && tiers !== null,
    error,
    updateServicePrice,
    updateTierPrice,
  };
}
