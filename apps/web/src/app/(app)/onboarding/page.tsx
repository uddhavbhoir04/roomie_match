import type { Metadata } from "next";
import { Suspense } from "react";

import { PageLoader } from "@/components/app/page-loader";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";

export const metadata: Metadata = {
  title: "Set up your profile",
  robots: { index: false, follow: false },
};

export default function OnboardingPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading…" />}>
      <OnboardingFlow />
    </Suspense>
  );
}
