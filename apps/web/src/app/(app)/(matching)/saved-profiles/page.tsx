import type { Metadata } from "next";

import { SavedScreen } from "@/components/matching/saved-screen";

export const metadata: Metadata = { title: "Saved profiles" };

export default function SavedProfilesPage() {
  return <SavedScreen />;
}
