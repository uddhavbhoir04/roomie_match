import type { Metadata } from "next";

import { SimplePage } from "@/components/layout/simple-page";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "About",
  description: "Why we're building RoomieMatch — lifestyle-based roommate matching for India.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <SimplePage
      eyebrow="About"
      title="Sharing a home should feel comfortable"
      intro={`${siteConfig.name} is an India-first roommate matching platform. We help people find flatmates whose habits, budgets and routines fit their own — starting in ${siteConfig.launchCity}.`}
    >
      <p>
        Most roommate searches happen in crowded group chats where you only learn
        about someone&apos;s sleep schedule, cleanliness or guest policy after
        you&apos;ve signed an 11-month agreement. We think those conversations
        should happen first.
      </p>
      <p>
        We&apos;re starting with {siteConfig.launchAreas.join(", ")}, and will
        expand to more Indian cities after launch.
      </p>
    </SimplePage>
  );
}
