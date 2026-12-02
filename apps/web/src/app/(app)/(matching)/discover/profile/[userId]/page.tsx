import type { Metadata } from "next";
import { Suspense } from "react";

import { PageLoader } from "@/components/app/page-loader";
import { ProfileRoute } from "@/components/matching/route-params";

export const metadata: Metadata = { title: "Flatmate profile" };

export default function DiscoverProfilePage() {
  return (
    <Suspense fallback={<PageLoader label="Loading profile…" />}>
      <ProfileRoute />
    </Suspense>
  );
}
