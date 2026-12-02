import type { Metadata } from "next";

import { FiltersForm } from "@/components/matching/filters-form";

export const metadata: Metadata = { title: "Discovery filters" };

export default function DiscoverFiltersPage() {
  return <FiltersForm />;
}
