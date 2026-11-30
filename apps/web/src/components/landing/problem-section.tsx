import { FadeIn } from "@/components/motion/fade-in";
import { conflicts } from "@/data/landing-content";

import { SectionHeading } from "./section-heading";

export function ProblemSection() {
  return (
    <section aria-labelledby="problem-heading" className="section-y bg-white">
      <div className="container-page">
        <SectionHeading
          id="problem-heading"
          eyebrow="The problem"
          title="Eleven months is a long time to live with the wrong person."
          description="Most roommate searches stop at rent and location. The conflicts start with everything else."
        />

        <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {conflicts.map((item, i) => (
            <li
              key={item.title}
              className={i < 3 ? "lg:col-span-2" : "lg:col-span-3"}
            >
              <FadeIn delay={i * 0.06} className="h-full">
                <article className="flex h-full flex-col rounded-3xl bg-cream p-6 ring-1 ring-ink/5">
                  <span className="grid size-11 place-items-center rounded-2xl bg-coral-tint text-coral-ink">
                    <item.icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-ink">{item.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                  <p className="mt-auto pt-5 text-sm font-medium text-ink italic">
                    “{item.quote}”
                  </p>
                </article>
              </FadeIn>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
