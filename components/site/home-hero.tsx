"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import type { SiteImage } from "@/lib/site-images";

export type HeroSlide = { image: SiteImage; eyebrow: string; heading: string };

type Labels = { region: string; previous: string; next: string; goTo: string; pause: string; play: string; cta: string };

const INTERVAL_MS = 6500;

// Full-width photo slider with a centred heading and the booking button, as
// on the clinic's home page. The first slide's heading is the page's h1.
// Auto-advance can be paused (WCAG 2.2.2) and never runs with reduced motion.
export function HomeHero({ slides, labels }: { slides: HeroSlide[]; labels: Labels }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const go = useCallback((next: number) => setIndex((next + slides.length) % slides.length), [slides.length]);

  const running = !paused && !hovered && !reducedMotion && slides.length > 1;
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => go(index + 1), INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [running, index, go]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={labels.region}
      className="relative isolate flex min-h-[26rem] items-center justify-center overflow-hidden bg-ink sm:min-h-[32rem] lg:min-h-[37rem]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {slides.map((slide, i) => (
        <div
          key={slide.image.src}
          className={`absolute inset-0 -z-10 transition-opacity duration-1000 ${i === index ? "opacity-100" : "opacity-0"}`}
          aria-hidden
        >
          <Image src={slide.image.src} alt="" fill priority={i === 0} sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-black/45" />
        </div>
      ))}

      <div className="site-container relative py-16 text-center text-white">
        <div className="grid">
          {slides.map((slide, i) => {
            const Heading = i === 0 ? "h1" : "p";
            const active = i === index;
            return (
              <div
                key={slide.heading}
                aria-hidden={!active}
                className={`col-start-1 row-start-1 transition-all duration-700 ${active ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}
              >
                <p className="text-xs font-bold uppercase tracking-[0.2em] sm:text-sm">{slide.eyebrow}</p>
                <Heading className="mx-auto mt-4 max-w-3xl font-heading text-[2.25rem] font-bold leading-[1.1] sm:text-5xl lg:text-[4rem]">
                  {slide.heading}
                </Heading>
              </div>
            );
          })}
        </div>
        <Link href="/book" className="btn btn-primary mt-10">
          {labels.cta}
        </Link>
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label={labels.previous}
            className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition-colors hover:bg-white/30 sm:flex lg:left-8"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label={labels.next}
            className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition-colors hover:bg-white/30 sm:flex lg:right-8"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
          <div className="absolute inset-x-0 bottom-5 flex items-center justify-center gap-2">
            {slides.map((slide, i) => (
              <button
                key={slide.image.src}
                type="button"
                onClick={() => go(i)}
                aria-label={labels.goTo.replace("{number}", String(i + 1))}
                aria-current={i === index}
                className="flex h-6 w-6 items-center justify-center"
              >
                <span className={`block h-2.5 rounded-full transition-all ${i === index ? "w-6 bg-white" : "w-2.5 bg-white/55"}`} />
              </button>
            ))}
            {!reducedMotion && (
              <button
                type="button"
                onClick={() => setPaused((v) => !v)}
                aria-label={paused ? labels.play : labels.pause}
                className="ml-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30"
              >
                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
