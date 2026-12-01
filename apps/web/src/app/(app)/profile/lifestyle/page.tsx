import type { Metadata } from "next";

import { LifestyleEditor } from "@/components/profile/lifestyle-editor";

export const metadata: Metadata = { title: "Lifestyle & preferences", robots: { index: false, follow: false } };

export default function EditLifestylePage() {
  return <LifestyleEditor />;
}
