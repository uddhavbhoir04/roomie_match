import { FadeIn } from "@/components/motion/fade-in";
import { benefits } from "@/data/landing-content";

import { SectionHeading } from "./section-heading";

export function Benefits() {
  return (
    <section id="why" aria-labelledby="why-heading" className="section-y bg-white">
      <div className="container-page">
        <SectionHeading
          id="why-heading"
          eyebrow="Why RoomieMatch"
          title="The right roommate changes everything about a flat"
          description="Same rent, same commute — but a completely different home when the person you live with fits your life."
        />

        <ul className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((item, i) => (
            <li key={item.title}>
              <FadeIn delay={(i % 3) * 0.06} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-lavender-tint text-lavender-ink">
                  <item.icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-ink">{item.title}</h3>
                  <p className="mt-1.5 leading-relaxed text-muted-foreground">{item.description}</p>
                </div>
              </FadeIn>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
