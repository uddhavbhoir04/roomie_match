import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = {
  title: "Get started",
  robots: { index: false, follow: true },
};

export default function GetStartedPage() {
  return (
    <ComingSoon
      title="Find your roommate"
      intro="Sign-ups open soon. You'll create a profile, share your lifestyle and choose what's non-negotiable — then we'll show you people who fit."
    />
  );
}
