import type { Metadata } from "next";

import { MatchesScreen } from "@/components/matching/matches-screen";

export const metadata: Metadata = { title: "Your matches" };

export default function MatchesPage() {
  return <MatchesScreen />;
}
