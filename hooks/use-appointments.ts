"use client";

import { useCallback, useEffect, useState } from "react";
import {
  bookAppointment as bookAppointmentAction,
  cancelAppointment as cancelAppointmentAction,
  getMyAppointments,
} from "@/lib/server/actions/portal";
import type { Appointment, ServiceCategoryRow, ServiceRow } from "@/lib/supabase/types";

export function useAppointments() {
  const [appointments, setAppointments] = useState<Appointment[] | null>(null);
  const [categories, setCategories] = useState<ServiceCategoryRow[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback((result: Awaited<ReturnType<typeof getMyAppointments>>) => {
    if (result.error !== null) {
      setError(result.error);
      return;
    }
    setAppointments(result.data.appointments);
    setCategories(result.data.categories);
    setServices(result.data.services);
  }, []);

  const load = useCallback(async () => apply(await getMyAppointments()), [apply]);

  // Fetch on mount. The flag drops a response that arrives after unmount.
  useEffect(() => {
    let active = true;
    getMyAppointments().then((result) => {
      if (active) apply(result);
    });
    return () => {
      active = false;
    };
  }, [apply]);

  const bookAppointment = useCallback(
    async (petId: string, serviceId: string, requestedAtIso: string) => {
      const { error: actionError } = await bookAppointmentAction(petId, serviceId, requestedAtIso);
      if (actionError) return { error: actionError };
      await load();
      return { error: null };
    },
    [load]
  );

  const cancelAppointment = useCallback(
    async (id: string) => {
      const { error: actionError } = await cancelAppointmentAction(id);
      if (actionError) return { error: actionError };
      await load();
      return { error: null };
    },
    [load]
  );

  return {
    appointments,
    categories,
    services,
    loaded: appointments !== null,
    error,
    bookAppointment,
    cancelAppointment,
  };
}
