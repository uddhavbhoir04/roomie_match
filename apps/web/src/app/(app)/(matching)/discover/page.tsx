import type { Metadata } from "next";

import { DiscoverScreen } from "@/components/matching/discover-screen";

export const metadata: Metadata = { title: "Discover flatmates" };

export default function DiscoverPage() {
  return <DiscoverScreen />;
}
