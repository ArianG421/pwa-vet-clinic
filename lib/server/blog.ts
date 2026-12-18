import "server-only";
import { localizePost, type LocalizedPost, type PostRow } from "@/lib/blog";
import { isSupabaseConfigured, supabaseUrl } from "@/lib/supabase/config";
import { createPublicClient } from "@/lib/supabase/public";

// Published posts, read as an anonymous visitor (RLS shows only published
// posts), so staff see exactly what customers see.

export async function getPublishedPosts(locale: string): Promise<LocalizedPost[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await createPublicClient()
    .from("posts")
    .select("*")
    .eq("published", true)
    .order("published_at", { ascending: false });
  if (error) {
    console.error("[blog] read failed", error.code);
    return [];
  }
  return ((data ?? []) as PostRow[]).map((p) => localizePost(p, locale, supabaseUrl));
}

export async function getPublishedPost(slug: string, locale: string): Promise<LocalizedPost | null> {
  if (!isSupabaseConfigured || !/^[a-z0-9-]{1,100}$/.test(slug)) return null;
  const { data, error } = await createPublicClient()
    .from("posts")
    .select("*")
    .eq("published", true)
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    console.error("[blog] read failed", error.code);
    return null;
  }
  return data ? localizePost(data as PostRow, locale, supabaseUrl) : null;
}

// Slugs and dates for the sitemap.
export async function getPublishedSlugs(): Promise<{ slug: string; updatedAt: string }[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await createPublicClient().from("posts").select("slug, updated_at").eq("published", true);
  if (error) return [];
  return (data ?? []).map((p) => ({ slug: p.slug as string, updatedAt: p.updated_at as string }));
}
