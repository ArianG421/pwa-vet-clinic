"use client";

import { useCallback, useEffect, useState } from "react";
import {
  addPet as addPetAction,
  deletePet as deletePetAction,
  getMyPets,
  updatePet as updatePetAction,
  uploadPetPhoto,
} from "@/lib/server/actions/portal";
import type { PetInput } from "@/lib/server/actions/portal";
import type { Pet } from "@/lib/supabase/types";

export type { PetInput };

export function usePets() {
  const [pets, setPets] = useState<Pet[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback((result: Awaited<ReturnType<typeof getMyPets>>) => {
    if (result.error !== null) setError(result.error);
    else setPets(result.data);
  }, []);

  const load = useCallback(async () => apply(await getMyPets()), [apply]);

  // Fetch on mount. The flag drops a response that arrives after unmount.
  useEffect(() => {
    let active = true;
    getMyPets().then((result) => {
      if (active) apply(result);
    });
    return () => {
      active = false;
    };
  }, [apply]);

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

  // Same client-side checks as the profile photo, for instant feedback; the
  // server checks size and the file's real type again.
  const uploadPhoto = useCallback(
    (id: string, file: File) => {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 3 * 1024 * 1024) {
        return Promise.resolve({ error: "invalid" });
      }
      const form = new FormData();
      form.append("file", file);
      return mutate(() => uploadPetPhoto(id, form));
    },
    [mutate]
  );

  return { pets, loaded: pets !== null, error, addPet, updatePet, deletePet, uploadPhoto };
}
