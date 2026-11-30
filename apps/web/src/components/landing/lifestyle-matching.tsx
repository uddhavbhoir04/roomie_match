import { Check } from "lucide-react";

import { FadeIn } from "@/components/motion/fade-in";
import { Badge } from "@/components/ui/badge";
import {
  importanceLevels,
  lifestyleCategories,
  samplePreferences,
} from "@/data/landing-content";
import { cn } from "@/lib/utils";
import type { PreferenceImportance } from "@/types/roommate";

import { SectionHeading } from "./section-heading";

const importanceStyle: Record<PreferenceImportance, { badge: "sand" | "lavender" | "coral"; dot: string }> = {
  flexible: { badge: "sand", dot: "bg-ink-subtle" },
  important: { badge: "lavender", dot: "bg-lavender-ink" },
  non_negotiable: { badge: "coral", dot: "bg-coral" },
};

const importanceLabel = Object.fromEntries(
  importanceLevels.map((l) => [l.level, l.label]),
) as Record<PreferenceImportance, string>;

export function LifestyleMatching() {
  return (
    <section id="lifestyle" aria-labelledby="lifestyle-heading" className="section-y bg-sand">
      <div className="container-page grid gap-14 lg:grid-cols-2 lg:items-center lg:gap-16">
        <div>
          <SectionHeading
            id="lifestyle-heading"
            align="left"
            eyebrow="Lifestyle matching"
            title="We match the everyday stuff that actually causes fights"
            description="Rent and location get you a shortlist. Lifestyle decides whether you'll still be friends in month ten. Tell us how you live and how much each habit matters to you."
          />

          <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
            {lifestyleCategories.map((cat, i) => (
              <li key={cat.label}>
                <FadeIn delay={i * 0.04} className="h-full">
                  <div className="h-full rounded-2xl bg-white p-4 ring-1 ring-ink/5">
                    <cat.icon className="size-5 text-coral-ink" aria-hidden="true" />
                    <p className="mt-3 text-sm font-semibold text-ink">{cat.label}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{cat.example}</p>
                  </div>
                </FadeIn>
              </li>
            ))}
          </ul>
        </div>

        <FadeIn>
          <div className="rounded-[2rem] bg-white p-6 shadow-lift ring-1 ring-ink/5 sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xl font-bold text-ink">Your preferences</h3>
              <Badge variant="lavender">Example</Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Every preference has an importance level.
            </p>

            <ul className="mt-6 divide-y divide-border">
              {samplePreferences.map((pref) => (
                <li key={pref.label} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm text-muted-foreground">{pref.label}</p>
                    <p className="font-semibold text-ink">{pref.value}</p>
                  </div>
                  <Badge variant={importanceStyle[pref.importance].badge} className="h-6 px-2.5">
                    {importanceLabel[pref.importance]}
                  </Badge>
                </li>
              ))}
            </ul>

            <div className="mt-6 grid gap-2">
              {importanceLevels.map((level) => (
                <div key={level.level} className="flex flex-col gap-1 rounded-2xl bg-cream px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
                  <p className="flex shrink-0 items-center gap-2 text-sm font-semibold text-ink sm:w-36">
                    <span className={cn("size-2 rounded-full", importanceStyle[level.level].dot)} aria-hidden="true" />
                    {level.label}
                  </p>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {level.description}
                  </p>
                </div>
              ))}
            </div>

            <p className="mt-6 flex items-start gap-2 rounded-2xl bg-green-tint p-4 text-sm text-green-ink">
              <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Non-negotiables filter people out before you ever see them — so a
              smoker never shows up in a smoke-free search.
            </p>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
