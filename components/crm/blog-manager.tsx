"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ExternalLink, Eye, EyeOff, ImagePlus, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { PawLoader } from "@/components/paw-loader";
import { Eyebrow } from "@/components/site/paw-icon";
import { PostBody } from "@/components/blog/post-body";
import {
  deletePost,
  getCrmPosts,
  removePostImage,
  savePost,
  uploadPostImage,
  type PostInput,
} from "@/lib/server/actions/blog";
import { postImageUrl, slugify, type PostRow } from "@/lib/blog";
import { localizePath } from "@/lib/i18n/localize-path";
import { supabaseUrl } from "@/lib/supabase/config";

type Draft = { id: string | null; values: PostInput; imagePath: string | null };

const EMPTY: PostInput = {
  slug: "",
  title_sv: "",
  title_en: "",
  excerpt_sv: "",
  excerpt_en: "",
  body_sv: "",
  body_en: "",
  image_alt_sv: "",
  image_alt_en: "",
  published_on: "",
  published: false,
};

function draftFrom(post: PostRow): Draft {
  return {
    id: post.id,
    imagePath: post.image_path,
    values: {
      slug: post.slug,
      title_sv: post.title_sv,
      // An English title equal to the Swedish one was filled in by the
      // server as a fallback; show it as empty again.
      title_en: post.title_en === post.title_sv ? "" : post.title_en,
      excerpt_sv: post.excerpt_sv,
      excerpt_en: post.excerpt_en,
      body_sv: post.body_sv,
      body_en: post.body_en,
      image_alt_sv: post.image_alt_sv ?? "",
      image_alt_en: post.image_alt_en ?? "",
      published_on: post.published_at ? post.published_at.slice(0, 10) : "",
      published: post.published,
    },
  };
}

const inputClass =
  "mt-1 w-full rounded-2xl border border-black/10 bg-surface px-3 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none";
const labelClass = "block text-xs font-semibold text-ink-muted";

export function BlogManager() {
  const t = useTranslations("crm.blog");
  const tf = useTranslations("crm.blog.form");
  const locale = useLocale();
  const [posts, setPosts] = useState<PostRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLFormElement>(null);

  const apply = useCallback((result: Awaited<ReturnType<typeof getCrmPosts>>) => {
    if (result.error !== null) setError(result.error);
    else setPosts(result.data);
  }, []);

  const reload = useCallback(async () => apply(await getCrmPosts()), [apply]);

  // Fetch on mount. The flag drops a response that arrives after unmount.
  useEffect(() => {
    let active = true;
    getCrmPosts().then((result) => {
      if (active) apply(result);
    });
    return () => {
      active = false;
    };
  }, [apply]);

  function open(next: Draft) {
    setDraft(next);
    setPreview(false);
    setError(null);
    setNotice(null);
    requestAnimationFrame(() => editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function set<K extends keyof PostInput>(key: K, value: PostInput[K]) {
    setDraft((d) => (d ? { ...d, values: { ...d.values, [key]: value } } : d));
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const result = await savePost(draft.id, draft.values);
    if (result.error !== null) {
      setError(result.error);
    } else {
      setDraft(draftFrom(result.data));
      setNotice(tf("saved"));
      await reload();
    }
    setBusy(false);
  }

  async function handleImage(file: File | undefined) {
    if (!draft?.id || !file) return;
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.set("file", file);
    const result = await uploadPostImage(draft.id, form);
    if (result.error !== null) setError(result.error);
    else {
      setDraft((d) => (d ? { ...d, imagePath: result.data } : d));
      await reload();
    }
    if (fileInput.current) fileInput.current.value = "";
    setBusy(false);
  }

  async function handleRemoveImage() {
    if (!draft?.id) return;
    setBusy(true);
    const result = await removePostImage(draft.id);
    if (result.error !== null) setError(result.error);
    else {
      setDraft((d) => (d ? { ...d, imagePath: null } : d));
      await reload();
    }
    setBusy(false);
  }

  async function handleDelete(post: PostRow) {
    if (!window.confirm(t("confirmDelete", { title: post.title_sv }))) return;
    setBusy(true);
    setError(null);
    const result = await deletePost(post.id);
    if (result.error !== null) setError(result.error);
    else {
      if (draft?.id === post.id) setDraft(null);
      await reload();
    }
    setBusy(false);
  }

  const v = draft?.values;
  const imageUrl = postImageUrl(supabaseUrl, draft?.imagePath ?? null);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <Eyebrow>{t("eyebrow")}</Eyebrow>
      <h1 className="mt-1 heading-lg">{t("title")}</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-muted">{t("subtitle")}</p>

      <div className="mt-6">
        <button
          type="button"
          onClick={() => open({ id: null, imagePath: null, values: EMPTY })}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-700 font-heading px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
        >
          <Plus className="h-4 w-4" /> {t("newPost")}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-4 text-sm text-brand-700">
          {notice}
        </p>
      )}

      {!posts ? (
        !error && <PawLoader />
      ) : posts.length === 0 ? (
        <p className="mt-6 text-sm text-ink-muted">{t("empty")}</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {posts.map((post) => (
            <li key={post.id} className="card p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-1 font-semibold ${post.published ? "bg-brand-700 text-white" : "bg-surface-muted text-ink-muted"}`}
                    >
                      {t(`status.${post.published ? "published" : "draft"}`)}
                    </span>
                    {post.published_at && <span className="text-ink-muted">{post.published_at.slice(0, 10)}</span>}
                  </p>
                  <p className="mt-2 font-medium text-ink">{post.title_sv}</p>
                  <p className="text-xs text-ink-muted">/blog/{post.slug}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {post.published && (
                    <a
                      href={localizePath(`/blog/${post.slug}`, locale)}
                      target="_blank"
                      rel="noopener"
                      className="inline-flex items-center gap-1 rounded-full border border-black/10 px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-muted"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> {t("view")}
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => open(draftFrom(post))}
                    className="inline-flex items-center gap-1 rounded-full border border-black/10 px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-muted"
                  >
                    <Pencil className="h-3.5 w-3.5" /> {t("edit")}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDelete(post)}
                    className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> {t("delete")}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {draft && v && (
        <form ref={editorRef} onSubmit={handleSave} className="mt-10 scroll-mt-24 card p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-ink">{draft.id ? tf("titleEdit") : tf("titleNew")}</h2>
            <button
              type="button"
              onClick={() => setDraft(null)}
              aria-label={tf("cancel")}
              className="rounded-full p-1.5 text-ink-muted hover:bg-surface-muted"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {(["sv", "en"] as const).map((lang) => (
              <fieldset key={lang} className="space-y-3">
                <legend className="text-sm font-semibold text-ink">{lang === "sv" ? tf("swedish") : tf("english")}</legend>
                <label className={labelClass}>
                  {tf("title")}
                  <input
                    className={inputClass}
                    value={v[`title_${lang}`]}
                    onChange={(e) => set(`title_${lang}`, e.target.value)}
                    maxLength={160}
                    required={lang === "sv"}
                  />
                </label>
                <label className={labelClass}>
                  {tf("excerpt")}
                  <textarea
                    className={`${inputClass} min-h-20`}
                    value={v[`excerpt_${lang}`]}
                    onChange={(e) => set(`excerpt_${lang}`, e.target.value)}
                    maxLength={400}
                  />
                </label>
                <label className={labelClass}>
                  {tf("body")}
                  <textarea
                    className={`${inputClass} min-h-80 font-mono text-[0.8125rem] leading-relaxed`}
                    value={v[`body_${lang}`]}
                    onChange={(e) => set(`body_${lang}`, e.target.value)}
                    maxLength={30000}
                    aria-describedby="post-body-help"
                  />
                </label>
              </fieldset>
            ))}
          </div>
          <p id="post-body-help" className="mt-2 text-xs text-ink-muted">{tf("bodyHelp")}</p>

          <button
            type="button"
            onClick={() => setPreview((p) => !p)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-black/10 px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-muted"
            aria-expanded={preview}
          >
            {preview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />} {preview ? tf("hidePreview") : tf("preview")}
          </button>
          {preview && (
            <div className="mt-4 rounded-3xl border border-black/5 bg-beige p-6">
              <h3 className="heading-lg">{v.title_sv}</h3>
              {v.excerpt_sv && <p className="mt-3 text-lg font-medium text-ink">{v.excerpt_sv}</p>}
              <PostBody body={v.body_sv} className="prose-clinic mt-4" />
            </div>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              {tf("slug")}
              <input
                className={inputClass}
                value={v.slug}
                placeholder={slugify(v.title_sv)}
                onChange={(e) => set("slug", e.target.value)}
                onBlur={(e) => set("slug", slugify(e.target.value))}
                maxLength={100}
                aria-describedby="post-slug-help"
              />
              <span id="post-slug-help" className="mt-1 block font-normal">{tf("slugHelp")}</span>
            </label>
            <label className={labelClass}>
              {tf("publishedOn")}
              <input
                type="date"
                className={inputClass}
                value={v.published_on}
                onChange={(e) => set("published_on", e.target.value)}
                aria-describedby="post-date-help"
              />
              <span id="post-date-help" className="mt-1 block font-normal">{tf("publishedOnHelp")}</span>
            </label>
          </div>

          <label className="mt-6 flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={v.published} onChange={(e) => set("published", e.target.checked)} />
            {tf("published")}
          </label>

          <div className="mt-6 border-t border-black/5 pt-4">
            <p className="text-sm font-semibold text-ink">{tf("image")}</p>
            <p className="text-xs text-ink-muted">{tf("imageHint")}</p>
            {imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- public Supabase image, as for offers
              <img src={imageUrl} alt="" className="mt-3 h-40 w-full max-w-sm rounded-xl object-cover" />
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                aria-label={tf("uploadImage")}
                onChange={(e) => handleImage(e.target.files?.[0])}
              />
              <button
                type="button"
                disabled={!draft.id || busy}
                onClick={() => fileInput.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-muted disabled:opacity-60"
              >
                <ImagePlus className="h-4 w-4" /> {tf("uploadImage")}
              </button>
              {draft.imagePath && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRemoveImage}
                  className="rounded-full border border-black/10 px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-muted disabled:opacity-60"
                >
                  {tf("removeImage")}
                </button>
              )}
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {(["sv", "en"] as const).map((lang) => (
                <label key={lang} className={labelClass}>
                  {tf("imageAlt")} ({lang.toUpperCase()})
                  <input
                    className={inputClass}
                    value={v[`image_alt_${lang}`] ?? ""}
                    onChange={(e) => set(`image_alt_${lang}`, e.target.value)}
                    maxLength={200}
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-700 font-heading px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {busy ? tf("saving") : tf("save")}
            </button>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="rounded-full border border-black/10 px-5 py-2.5 text-sm font-semibold text-ink hover:bg-surface-muted"
            >
              {tf("cancel")}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
