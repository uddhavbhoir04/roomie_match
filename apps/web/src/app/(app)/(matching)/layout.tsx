import type { Metadata } from "next";

import { MatchingShell } from "@/components/matching/matching-shell";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export const instant = false;

/** Discovery, matches and saved profiles: signed-in (parent layout) + complete profile (MatchingShell). */
export default function MatchingLayout({ children }: { children: React.ReactNode }) {
  return <MatchingShell>{children}</MatchingShell>;
}
