"use client";

import { useId, useState } from "react";
import { Plus } from "lucide-react";
import type { FaqItem } from "@/lib/data/faq";

// Questions with thin lines between them and a "+" on the right, as on the
// clinic's FAQ page. One answer open at a time per list.
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const baseId = useId();

  return (
    <ul className="border-t border-black/10">
      {items.map((item) => {
        const open = openSlug === item.slug;
        const panelId = `${baseId}-${item.slug}`;
        return (
          <li key={item.slug} className="border-b border-black/10">
            <h3>
              <button
                type="button"
                onClick={() => setOpenSlug(open ? null : item.slug)}
                aria-expanded={open}
                aria-controls={panelId}
                className="flex w-full items-center justify-between gap-6 py-5 text-left font-heading text-[1.0625rem] font-bold text-ink transition-colors hover:text-brand-700"
              >
                {item.question}
                <Plus className={`h-5 w-5 shrink-0 text-brand-700 transition-transform duration-300 ${open ? "rotate-45" : ""}`} aria-hidden />
              </button>
            </h3>
            <div id={panelId} hidden={!open} className="whitespace-pre-line pb-6 leading-relaxed text-ink-muted">
              {item.answer}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
