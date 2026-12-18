"use client";

import { useCallback, useEffect, useState } from "react";
import { addPet as addPetAction, deletePet as deletePetAction, getMyPets, updatePet as updatePetAction } from "@/lib/server/actions/portal";
import type { PetInput } from "@/lib/server/actions/portal";
import type { Pet } from "@/lib/supabase/types";

export type { PetInput };

export function usePets() {
  const [pets, setPets] = useState<Pet[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await getMyPets();
    if (result.error !== null) setError(result.error);
    else setPets(result.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const mutate = useCallback(
    async (run: () => Promise<{ error: string | null }>) => {
      const { error: actionError } = await run();
      if (actionError) return { error: actionError };
      await load();
      return { error: null };
    },
    [load]
  );

  const addPet = useCallback((input: PetInput) => mutate(() => addPetAction(input)), [mutate]);
  const updatePet = useCallback((id: string, input: PetInput) => mutate(() => updatePetAction(id, input)), [mutate]);
  const deletePet = useCallback((id: string) => mutate(() => deletePetAction(id)), [mutate]);

  return { pets, loaded: pets !== null, error, addPet, updatePet, deletePet };
}
