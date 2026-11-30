import { Info } from "lucide-react";

import { FadeIn } from "@/components/motion/fade-in";
import { RoommateCard } from "@/components/roommate/roommate-card";
import { demoProfiles } from "@/data/demo-profiles";

import { SectionHeading } from "./section-heading";

export function DemoProfiles() {
  return (
    <section id="profiles" aria-labelledby="profiles-heading" className="section-y">
      <div className="container-page">
        <SectionHeading
          id="profiles-heading"
          eyebrow="Preview"
          title="See what a lifestyle profile looks like"
          description="Budget, area, sleep and cleaning at a glance — plus the habits that make someone easy to live with."
        />

        <p className="mx-auto mt-6 flex max-w-2xl items-start justify-center gap-2 rounded-2xl bg-lavender-tint px-4 py-3 text-left text-sm text-lavender-ink sm:items-center">
          <Info className="mt-0.5 size-4 shrink-0 sm:mt-0" aria-hidden="true" />
          These are fictional demo profiles for illustration only. They are not
          real or registered users, and the match scores are examples.
        </p>

        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {demoProfiles.map((profile, i) => (
            <li key={profile.id}>
              <FadeIn delay={(i % 3) * 0.06} className="h-full">
                <RoommateCard profile={profile} />
              </FadeIn>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
