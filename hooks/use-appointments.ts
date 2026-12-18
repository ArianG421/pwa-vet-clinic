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

  const load = useCallback(async () => {
    const result = await getMyAppointments();
    if (result.error !== null) {
      setError(result.error);
      return;
    }
    setAppointments(result.data.appointments);
    setCategories(result.data.categories);
    setServices(result.data.services);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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
