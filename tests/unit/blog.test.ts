import { describe, expect, it } from "vitest";
import { localizePost, parseBody, parseInline, postImageUrl, readingMinutes, safeHref, slugify, type PostRow } from "@/lib/blog";

describe("slugify", () => {
  it("strips Swedish letters, accents and punctuation", () => {
    expect(slugify("Är din hund rädd för fyrverkerier?")).toBe("ar-din-hund-radd-for-fyrverkerier");
    expect(slugify("  Munhälsa – så tar du hand om tänderna!  ")).toBe("munhalsa-sa-tar-du-hand-om-tanderna");
    expect(slugify("---")).toBe("");
  });
});

describe("safeHref", () => {
  it("keeps same-site paths, https, mailto and tel", () => {
    expect(safeHref("/book")).toBe("/book");
    expect(safeHref("https://jordbruksverket.se")).toBe("https://jordbruksverket.se");
    expect(safeHref("mailto:info@example.se")).toBe("mailto:info@example.se");
    expect(safeHref("tel:+46406161260")).toBe("tel:+46406161260");
  });
  it("drops script, protocol-relative and plain http links", () => {
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("//evil.example")).toBeNull();
    expect(safeHref("/\\evil.example")).toBeNull();
    expect(safeHref("http://example.se")).toBeNull();
    expect(safeHref("data:text/html,hi")).toBeNull();
  });
});

describe("parseInline", () => {
  it("finds bold text and safe links, and keeps unsafe link text as text", () => {
    expect(parseInline("Boka **nu** via [bokningen](/book) eller [här](javascript:x).")).toEqual([
      { type: "text", text: "Boka " },
      { type: "bold", text: "nu" },
      { type: "text", text: " via " },
      { type: "link", text: "bokningen", href: "/book" },
      { type: "text", text: " eller " },
      { type: "text", text: "här" },
      { type: "text", text: "." },
    ]);
  });
});

describe("parseBody", () => {
  it("builds headings, paragraphs and lists", () => {
    const blocks = parseBody("Första\nraden\n\n## Rubrik\n- ett\n* två\n\n### Liten\nSista");
    expect(blocks.map((b) => b.type)).toEqual(["p", "h2", "ul", "h3", "p"]);
    expect(blocks[0]).toEqual({ type: "p", content: [{ type: "text", text: "Första raden" }] });
    expect(blocks[2]).toEqual({
      type: "ul",
      items: [[{ type: "text", text: "ett" }], [{ type: "text", text: "två" }]],
    });
  });
  it("treats HTML as plain text", () => {
    expect(parseBody("<script>alert(1)</script>")).toEqual([
      { type: "p", content: [{ type: "text", text: "<script>alert(1)</script>" }] },
    ]);
  });
});

describe("localizePost", () => {
  const row: PostRow = {
    id: "1",
    slug: "a",
    title_sv: "Titel",
    title_en: "Title",
    excerpt_sv: "Ingress",
    excerpt_en: "",
    body_sv: "Text",
    body_en: "",
    image_path: "1/x.webp",
    image_alt_sv: "Hund",
    image_alt_en: null,
    published: true,
    published_at: "2025-05-22T12:00:00Z",
    created_at: "",
    updated_at: "",
  };
  it("falls back to Swedish field by field", () => {
    const en = localizePost(row, "en", "https://x.supabase.co");
    expect(en.title).toBe("Title");
    expect(en.excerpt).toBe("Ingress");
    expect(en.imageAlt).toBe("Hund");
    expect(en.imageUrl).toBe("https://x.supabase.co/storage/v1/object/public/post-images/1/x.webp");
  });
  it("has no image URL without a path or Supabase URL", () => {
    expect(postImageUrl(undefined, "a.webp")).toBeNull();
    expect(postImageUrl("https://x.supabase.co", null)).toBeNull();
  });
});

describe("readingMinutes", () => {
  it("is at least one minute", () => {
    expect(readingMinutes("")).toBe(1);
    expect(readingMinutes("ord ".repeat(600))).toBe(3);
  });
});
