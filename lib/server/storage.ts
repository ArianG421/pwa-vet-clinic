import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { detectImageType, MAX_AVATAR_BYTES, type ImageType } from "@/lib/server/images";

// Private photo storage (supabase/add-pet-fields-and-private-storage.sql).
// Files are never public: pages get signed URLs that expire, created with
// the caller's own session, so storage policies decide whose photos can be
// signed (owner or MFA-verified staff).

export const SIGNED_URL_SECONDS = 60 * 60;

export async function signPaths(
  supabase: SupabaseClient,
  bucket: "avatars" | "pet-photos",
  paths: (string | null | undefined)[]
): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter((p): p is string => !!p))];
  const urls = new Map<string, string>();
  if (unique.length === 0) return urls;
  const { data } = await supabase.storage.from(bucket).createSignedUrls(unique, SIGNED_URL_SECONDS);
  for (const item of data ?? []) {
    if (item.path && item.signedUrl && !item.error) urls.set(item.path, item.signedUrl);
  }
  return urls;
}

// Reads an uploaded image from a form, trusting its bytes rather than its
// name or claimed type. Throws a ZodError (shown as "invalid") otherwise.
export async function readImageUpload(formData: FormData): Promise<{ bytes: Uint8Array; type: ImageType }> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_AVATAR_BYTES) {
    throw new z.ZodError([]);
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) throw new z.ZodError([]);
  return { bytes, type };
}

// Other extensions of the same base path, left over when someone replaces a
// JPEG with a PNG, for example.
export function siblingPaths(base: string, keepExtension: string): string[] {
  return ["jpg", "png", "webp"].filter((ext) => ext !== keepExtension).map((ext) => `${base}.${ext}`);
}
