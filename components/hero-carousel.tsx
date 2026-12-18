"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCarousel } from "@/hooks/use-carousel";
import type { HeroSlide } from "@/lib/data/gallery";
import { site } from "@/lib/site";

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const t = useTranslations("home.carousel");
  const { index, go, next, prev, pause, resume, onTouchStart, onTouchEnd } = useCarousel(slides.length, {
    intervalMs: 5500,
  });

  return (
    <div
      className="group relative aspect-[4/5] w-full overflow-hidden rounded-3xl shadow-2xl shadow-black/20 sm:aspect-[5/4]"
      onMouseEnter={pause}
      onMouseLeave={resume}
      onTouchStart={(e) => {
        pause();
        onTouchStart(e);
      }}
      onTouchEnd={(e) => {
        onTouchEnd(e);
        resume();
      }}
      role="region"
      aria-roledescription="carousel"
      aria-label={t("label", { siteName: site.name })}
    >
      {slides.map((slide, i) => (
        <div
          key={slide.src}
          className="absolute inset-0 transition-opacity duration-700 ease-out"
          style={{ opacity: i === index ? 1 : 0, pointerEvents: i === index ? "auto" : "none" }}
          aria-hidden={i !== index}
        >
          <Image
            src={slide.src}
            alt={slide.alt}
            fill
            priority={i === 0}
            sizes="(min-width: 768px) 480px, 100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent-300">{slide.eyebrow}</p>
            <p className="mt-1.5 text-lg font-semibold text-white sm:text-xl">{slide.title}</p>
            <p className="mt-1 text-sm text-white/80">{slide.body}</p>
          </div>
        </div>
      ))}

      <div aria-live="polite" className="sr-only">
        Slide {index + 1} of {slides.length}: {slides[index].title}
      </div>

      <button
        type="button"
        onClick={prev}
        aria-label={t("previous")}
        className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink opacity-0 shadow-md transition-opacity duration-200 group-hover:opacity-100 focus-visible:opacity-100"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={next}
        aria-label={t("next")}
        className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink opacity-0 shadow-md transition-opacity duration-200 group-hover:opacity-100 focus-visible:opacity-100"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      <div className="absolute right-2 top-2 flex">
        {slides.map((slide, i) => (
          // The visible dot is small; the button around it is 24×24 px so it
          // is easy to hit (WCAG 2.2 target size).
          <button
            key={slide.src}
            type="button"
            onClick={() => go(i)}
            aria-label={t("goTo", { number: i + 1 })}
            aria-current={i === index}
            className="group/dot flex h-6 min-w-6 items-center justify-center px-1"
          >
            <span
              className={`block h-1.5 rounded-full transition-all duration-300 ${
                i === index ? "w-6 bg-white" : "w-1.5 bg-white/50 group-hover/dot:bg-white/80"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
