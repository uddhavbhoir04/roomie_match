import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

export function CtaBanner() {
  return (
    <section aria-labelledby="cta-heading" className="pb-20 md:pb-28">
      <div className="container-page">
        <div className="relative overflow-hidden rounded-[2rem] bg-coral px-6 py-14 text-center sm:px-12 md:py-20">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 -left-16 size-72 rounded-full bg-white/15" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -bottom-28 size-80 rounded-full bg-lavender/40" />
          <div className="relative mx-auto max-w-2xl">
            <h2 id="cta-heading" className="text-3xl font-extrabold text-ink sm:text-4xl md:text-5xl">
              Find your space. Match your lifestyle.
            </h2>
            <p className="mt-4 text-lg text-ink">
              Be among the first in Mumbai to find a roommate who actually fits
              the way you live.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild size="xl" variant="dark">
                <Link href="/get-started">
                  Find Your Roommate
                  <ArrowRight data-icon="inline-end" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="xl" variant="outline" className="border-ink/15 bg-white/70 text-ink hover:bg-white">
                <Link href="/#how-it-works">How it works</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
