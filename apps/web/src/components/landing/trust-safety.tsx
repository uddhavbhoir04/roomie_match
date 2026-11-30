import { ShieldCheck } from "lucide-react";

import { FadeIn } from "@/components/motion/fade-in";
import { Badge } from "@/components/ui/badge";
import { safetyFeatures } from "@/data/landing-content";


export function TrustSafety() {
  return (
    <section id="safety" aria-labelledby="safety-heading" className="section-y bg-ink text-white">
      <div className="container-page grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <span className="grid size-12 place-items-center rounded-2xl bg-white/10 text-lavender">
            <ShieldCheck className="size-6" aria-hidden="true" />
          </span>
          <p className="mt-6 text-sm font-semibold tracking-wide text-coral uppercase">
            Trust &amp; safety
          </p>
          <h2 id="safety-heading" className="mt-3 text-3xl font-bold sm:text-4xl md:text-[2.75rem] md:leading-[1.1]">
            Safety is designed in from day one
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-white/75">
            Inviting someone into your home takes trust. These protections are
            on our roadmap and will roll out as RoomieMatch launches — we&apos;ll
            never label something verified until it truly is.
          </p>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2">
          {safetyFeatures.map((item, i) => (
            <li key={item.title} className={i === safetyFeatures.length - 1 ? "sm:col-span-2" : undefined}>
              <FadeIn delay={i * 0.05} className="h-full">
                <article className="h-full rounded-3xl bg-white/[0.06] p-6 ring-1 ring-white/10">
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid size-11 place-items-center rounded-2xl bg-white/10 text-lavender">
                      <item.icon className="size-5" aria-hidden="true" />
                    </span>
                    <Badge className="h-6 bg-white/10 px-2.5 text-white/85">Planned</Badge>
                  </div>
                  <h3 className="mt-5 text-lg font-bold">{item.title}</h3>
                  <p className="mt-2 leading-relaxed text-white/70">{item.description}</p>
                </article>
              </FadeIn>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
