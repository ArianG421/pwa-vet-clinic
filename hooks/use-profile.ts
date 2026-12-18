"use client";

import { useCallback, useEffect, useState } from "react";
import { getMyProfile, updateMyProfile, uploadMyAvatar } from "@/lib/server/actions/portal";
import type { ProfileInput } from "@/lib/server/actions/portal";
import type { Profile } from "@/lib/supabase/types";

export type { ProfileInput };

// Mirrors MAX_AVATAR_BYTES in lib/server/images.ts. Checked here only to
// give instant feedback; the server checks size and actual file type again.
const MAX_AVATAR_BYTES = 3 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback((result: Awaited<ReturnType<typeof getMyProfile>>) => {
    if (result.error !== null) setError(result.error);
    else setProfile(result.data);
    setLoaded(true);
  }, []);

  const load = useCallback(async () => apply(await getMyProfile()), [apply]);

  // Fetch on mount. The flag drops a response that arrives after unmount.
  useEffect(() => {
    let active = true;
    getMyProfile().then((result) => {
      if (active) apply(result);
    });
    return () => {
      active = false;
    };
  }, [apply]);

  const updateProfile = useCallback(
    async (input: ProfileInput) => {
      const { error: actionError } = await updateMyProfile(input);
      if (actionError) return { error: actionError };
      await load();
      return { error: null };
    },
    [load]
  );

  const uploadAvatar = useCallback(
    async (file: File) => {
      if (!ACCEPTED_TYPES.includes(file.type)) return { error: "Please choose a JPEG, PNG or WebP image." };
      if (file.size > MAX_AVATAR_BYTES) return { error: "Image must be smaller than 3 MB." };

      const formData = new FormData();
      formData.set("file", file);
      const { error: actionError } = await uploadMyAvatar(formData);
      if (actionError) return { error: actionError };
      await load();
      return { error: null };
    },
    [load]
  );

  return { profile, loaded, error, updateProfile, uploadAvatar };
}
