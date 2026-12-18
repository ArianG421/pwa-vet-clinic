"use server";

// Staff editor for blog posts. Every action checks for an MFA-verified staff
// session on the server, and RLS on public.posts and the post-images bucket
// enforces the same rule in the database.

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/server/auth";
import { logAudit } from "@/lib/server/audit";
import { must, runAction, UserFacingError, type ActionResult } from "@/lib/server/action-result";
import { readImageUpload } from "@/lib/server/storage";
import { POST_IMAGE_BUCKET, SLUG_PATTERN, slugify, type PostRow } from "@/lib/blog";

const id = z.string().uuid();
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

const postInput = z
  .object({
    slug: z.string().trim().max(100),
    title_sv: z.string().trim().min(1).max(160),
    title_en: z.string().trim().max(160),
    excerpt_sv: z.string().trim().max(400),
    excerpt_en: z.string().trim().max(400),
    body_sv: z.string().max(30000),
    body_en: z.string().max(30000),
    image_alt_sv: optionalText(200),
    image_alt_en: optionalText(200),
    // A date (YYYY-MM-DD) for posts moved from the old site; empty means
    // "when first published".
    published_on: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
    published: z.boolean(),
  })
  .transform(({ published_on, ...o }) => ({
    ...o,
    slug: o.slug ? slugify(o.slug) : slugify(o.title_sv),
    // The English title may be left empty; the Swedish one is shown instead.
    title_en: o.title_en || o.title_sv,
    body_sv: o.body_sv.trim(),
    body_en: o.body_en.trim(),
    ...(published_on ? { published_at: `${published_on}T12:00:00+00:00` } : {}),
  }))
  .refine((o) => SLUG_PATTERN.test(o.slug), { path: ["slug"], message: "invalid slug" });

export type PostInput = z.input<typeof postInput>;

const SLUG_TAKEN = "That web address is already used by another post.";

// The public blog pages are cached; refresh them after every change.
function refreshBlog() {
  revalidatePath("/[locale]/(marketing)/blog", "layout");
  revalidatePath("/sitemap.xml");
}

export async function getCrmPosts(): Promise<ActionResult<PostRow[]>> {
  return runAction("getCrmPosts", async () => {
    const { supabase } = await requireStaff();
    return must(
      "getCrmPosts",
      await supabase.from("posts").select("*").order("published_at", { ascending: false, nullsFirst: true })
    ) as PostRow[];
  });
}

// Creates a post when postId is null, otherwise updates it. Returns the row.
export async function savePost(postId: string | null, input: PostInput): Promise<ActionResult<PostRow>> {
  return runAction("savePost", async () => {
    const ctx = await requireStaff();
    const { supabase } = ctx;
    const values = postInput.parse(input);
    const result =
      postId === null
        ? await supabase.from("posts").insert(values).select("*").single()
        : await supabase.from("posts").update(values).eq("id", id.parse(postId)).select("*").single();
    if ((result.error as { code?: string } | null)?.code === "23505") throw new UserFacingError(SLUG_TAKEN);
    const row = must("savePost", result) as PostRow;
    refreshBlog();
    await logAudit(ctx, postId === null ? "post.create" : "post.update", { type: "post", id: row.id }, {
      title: row.title_sv,
      published: row.published,
    });
    return row;
  });
}

type Client = Awaited<ReturnType<typeof requireStaff>>["supabase"];

async function currentImagePath(supabase: Client, postId: string) {
  const row = must("postImage", await supabase.from("posts").select("image_path").eq("id", postId).single()) as {
    image_path: string | null;
  };
  return row.image_path;
}

export async function deletePost(postId: string): Promise<ActionResult<null>> {
  return runAction("deletePost", async () => {
    const ctx = await requireStaff();
    const { supabase } = ctx;
    const target = id.parse(postId);
    const imagePath = await currentImagePath(supabase, target);
    must("deletePost", await supabase.from("posts").delete().eq("id", target));
    if (imagePath) await supabase.storage.from(POST_IMAGE_BUCKET).remove([imagePath]);
    refreshBlog();
    await logAudit(ctx, "post.delete", { type: "post", id: target });
    return null;
  });
}

export async function uploadPostImage(postId: string, formData: FormData): Promise<ActionResult<string>> {
  return runAction("uploadPostImage", async () => {
    const ctx = await requireStaff();
    const { supabase } = ctx;
    const target = id.parse(postId);
    const { bytes, type } = await readImageUpload(formData);
    const oldPath = await currentImagePath(supabase, target);
    // A new name per upload: the bucket is public and cached.
    const path = `${target}/${randomUUID()}.${type.extension}`;
    must(
      "uploadPostImage",
      await supabase.storage.from(POST_IMAGE_BUCKET).upload(path, bytes, { contentType: type.mime })
    );
    must("uploadPostImage", await supabase.from("posts").update({ image_path: path }).eq("id", target));
    if (oldPath) await supabase.storage.from(POST_IMAGE_BUCKET).remove([oldPath]);
    refreshBlog();
    await logAudit(ctx, "post.image", { type: "post", id: target }, { change: "uploaded" });
    return path;
  });
}

export async function removePostImage(postId: string): Promise<ActionResult<null>> {
  return runAction("removePostImage", async () => {
    const ctx = await requireStaff();
    const { supabase } = ctx;
    const target = id.parse(postId);
    const oldPath = await currentImagePath(supabase, target);
    must("removePostImage", await supabase.from("posts").update({ image_path: null }).eq("id", target));
    if (oldPath) await supabase.storage.from(POST_IMAGE_BUCKET).remove([oldPath]);
    refreshBlog();
    await logAudit(ctx, "post.image", { type: "post", id: target }, { change: "removed" });
    return null;
  });
}
