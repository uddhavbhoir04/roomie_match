import Link from "next/link";
import { ArrowRight, Check, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/site-config";

import { HeroVisual } from "./hero-visual";

const reassurances = ["Free roommate matching", "Lifestyle-first profiles", "Mumbai first"];

export function Hero() {
  return (
    <section
      id="home"
      aria-labelledby="hero-heading"
      className="relative overflow-hidden"
    >
      {/* Soft background accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 right-[-10%] size-[36rem] rounded-full bg-coral-tint/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-12rem] left-[-12rem] size-[28rem] rounded-full bg-lavender-tint blur-3xl"
      />

      <div className="container-page relative grid items-center gap-14 pt-10 pb-20 md:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pt-20 lg:pb-28">
        <div className="max-w-xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-sm font-medium text-ink shadow-soft ring-1 ring-ink/5">
            <MapPin className="size-4 text-coral-ink" aria-hidden="true" />
            Launching in {siteConfig.launchCity}
            <span className="hidden text-muted-foreground sm:inline">
              · {siteConfig.launchAreas.slice(0, 3).join(", ")} & more
            </span>
          </p>

          <h1
            id="hero-heading"
            className="mt-6 text-[2.5rem] leading-[1.05] font-extrabold text-ink sm:text-5xl lg:text-[3.75rem]"
          >
            Your next roommate should match your{" "}
            <span className="relative whitespace-nowrap text-coral-ink">
              lifestyle
              <svg
                aria-hidden="true"
                viewBox="0 0 200 12"
                preserveAspectRatio="none"
                className="absolute -bottom-1.5 left-0 h-2.5 w-full text-coral"
              >
                <path
                  d="M2 9c40-6 120-9 196-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            .
          </h1>

          <p className="mt-6 text-lg leading-relaxed text-muted-foreground sm:text-xl">
            Find people who match your habits, budget and daily routine. Because
            sharing a home should feel comfortable.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="xl">
              <Link href="/get-started">
                Find Your Roommate
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="xl" variant="outline" className="bg-white">
              <Link href="/#how-it-works">Explore How It Works</Link>
            </Button>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft">
            {reassurances.map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5">
                <Check className="size-4 text-green" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <HeroVisual />
      </div>
    </section>
  );
}
