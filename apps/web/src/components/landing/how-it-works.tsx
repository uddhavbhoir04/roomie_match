import { FadeIn } from "@/components/motion/fade-in";
import { steps } from "@/data/landing-content";

import { SectionHeading } from "./section-heading";

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="section-y">
      <div className="container-page">
        <SectionHeading
          id="how-heading"
          eyebrow="How it works"
          title="From profile to flatmate in four steps"
          description="A simple flow designed around how people actually find shared flats in Mumbai."
        />

        <ol className="relative mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {/* connector line on desktop */}
          <div
            aria-hidden="true"
            className="absolute top-[2.75rem] right-[12%] left-[12%] hidden border-t-2 border-dashed border-coral/40 lg:block"
          />
          {steps.map((step, i) => (
            <li key={step.title} className="relative">
              <FadeIn delay={i * 0.08} className="h-full">
                <div className="flex h-full flex-col rounded-3xl bg-white p-6 shadow-soft ring-1 ring-ink/5">
                  <div className="flex items-center justify-between">
                    <span className="grid size-12 place-items-center rounded-2xl bg-coral text-ink">
                      <step.icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-heading text-sm font-bold text-ink-soft">
                      Step {i + 1}
                    </span>
                  </div>
                  <h3 className="mt-6 text-xl font-bold text-ink">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </FadeIn>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
