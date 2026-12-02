import type { Metadata } from "next";
import { Suspense } from "react";

import { PageLoader } from "@/components/app/page-loader";
import { MatchRoute } from "@/components/matching/route-params";

export const metadata: Metadata = { title: "Match details" };

export default function MatchDetailPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading match…" />}>
      <MatchRoute />
    </Suspense>
  );
}
