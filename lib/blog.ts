// Blog posts: types and pure helpers shared by the public pages, the CRM
// editor and the unit tests. No server-only imports here.

export type PostRow = {
  id: string;
  slug: string;
  title_sv: string;
  title_en: string;
  excerpt_sv: string;
  excerpt_en: string;
  body_sv: string;
  body_en: string;
  image_path: string | null;
  image_alt_sv: string | null;
  image_alt_en: string | null;
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type LocalizedPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  imageUrl: string | null;
  imageAlt: string;
  publishedAt: string | null;
  updatedAt: string;
};

export const POST_IMAGE_BUCKET = "post-images";

export function postImageUrl(supabaseUrl: string | undefined, path: string | null): string | null {
  if (!supabaseUrl || !path) return null;
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${POST_IMAGE_BUCKET}/${encoded}`;
}

// English falls back to Swedish field by field, so a post written only in
// Swedish still shows on the English site.
export function localizePost(post: PostRow, locale: string, supabaseUrl: string | undefined): LocalizedPost {
  const en = locale === "en";
  const pick = (sv: string, enText: string) => (en && enText.trim() ? enText : sv);
  return {
    id: post.id,
    slug: post.slug,
    title: pick(post.title_sv, post.title_en),
    excerpt: pick(post.excerpt_sv, post.excerpt_en),
    body: pick(post.body_sv, post.body_en),
    imageUrl: postImageUrl(supabaseUrl, post.image_path),
    imageAlt: pick(post.image_alt_sv ?? "", post.image_alt_en ?? ""),
    publishedAt: post.published_at,
    updatedAt: post.updated_at,
  };
}

// A URL-safe slug from a title: lower case, å/ä/ö and other accents
// stripped, words joined by hyphens.
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/g, "");
}

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// --- Body format -----------------------------------------------------------------
// Staff write the body as plain text with a few Markdown-style marks:
//   ## Heading      (### for a smaller heading)
//   - list item     (or "* ")
//   **bold**
//   [link text](https://… or /path)
// A blank line starts a new paragraph. Everything is rendered as React text,
// never as HTML, so nothing a post contains can run as code.

export type Inline = { type: "text"; text: string } | { type: "bold"; text: string } | { type: "link"; text: string; href: string };
export type Block =
  | { type: "h2"; content: Inline[] }
  | { type: "h3"; content: Inline[] }
  | { type: "p"; content: Inline[] }
  | { type: "ul"; items: Inline[][] };

// Only same-site paths, https links, mailto and tel are kept as links.
export function safeHref(href: string): string | null {
  const h = href.trim();
  if (h.startsWith("/") && !h.startsWith("//") && !h.startsWith("/\\")) return h;
  if (/^https:\/\/[^\s]+$/i.test(h)) return h;
  if (/^mailto:[^\s]+$/i.test(h) || /^tel:[+\d\s-]+$/i.test(h)) return h;
  return null;
}

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const pattern = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const m of text.matchAll(pattern)) {
    const index = m.index ?? 0;
    if (index > last) out.push({ type: "text", text: text.slice(last, index) });
    if (m[1] !== undefined) {
      out.push({ type: "bold", text: m[1] });
    } else {
      const href = safeHref(m[3]);
      out.push(href ? { type: "link", text: m[2], href } : { type: "text", text: m[2] });
    }
    last = index + m[0].length;
  }
  if (last < text.length) out.push({ type: "text", text: text.slice(last) });
  return out;
}

export function parseBody(body: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: Inline[][] | null = null;

  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: "p", content: parseInline(paragraph.join(" ")) });
    paragraph = [];
  };
  const flushList = () => {
    if (list?.length) blocks.push({ type: "ul", items: list });
    list = null;
  };

  for (const raw of body.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }
    const heading = /^(#{2,3})\s+(.*)$/.exec(line);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push({ type: heading[1].length === 2 ? "h2" : "h3", content: parseInline(heading[2]) });
      continue;
    }
    const item = /^[-*]\s+(.*)$/.exec(line);
    if (item) {
      flushParagraph();
      (list ??= []).push(parseInline(item[1]));
      continue;
    }
    flushList();
    paragraph.push(line);
  }
  flushParagraph();
  flushList();
  return blocks;
}

// Rough reading time in minutes (200 words per minute, at least 1).
export function readingMinutes(body: string): number {
  const words = body.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
