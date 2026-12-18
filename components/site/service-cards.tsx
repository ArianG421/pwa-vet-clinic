import Image from "next/image";
import { Link } from "@/lib/i18n/navigation";
import { categoryIconSrc } from "@/lib/site-images";

type Card = { slug: string; name: string; summary: string };

// The eight service cards: beige pattern, a line icon in a white circle,
// heading and a short text. Four columns on desktop, as on the clinic's site.
export function ServiceCards({ categories, headingLevel = "h3" }: { categories: Card[]; headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel;
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {categories.map((cat) => (
        <li key={cat.slug}>
          <Link
            href={`/services/${cat.slug}`}
            className="group bg-card-pattern flex h-full flex-col rounded-3xl px-6 pb-8 pt-7 transition-shadow duration-300 hover:shadow-[0_18px_40px_-18px_rgba(45,46,51,0.35)]"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-sm transition-transform duration-300 group-hover:-translate-y-1">
              <Image src={categoryIconSrc(cat.slug)} alt="" width={34} height={34} className="h-[34px] w-[34px] mix-blend-multiply" />
            </span>
            <Heading className="mt-5 text-xl font-bold leading-snug text-ink group-hover:text-brand-700">{cat.name}</Heading>
            <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-muted">{cat.summary}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
