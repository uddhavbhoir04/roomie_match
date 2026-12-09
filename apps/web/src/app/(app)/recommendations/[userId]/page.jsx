import { Suspense } from "react";
import { CompatibilityDetailScreen } from "@/components/recommendations/compatibility-detail-screen";

export const metadata = {
  title: "Compatibility Comparison | RoomieMatch",
  description: "Detailed lifestyle, budget, location, and move-in compatibility breakdown.",
};

async function CompatibilityContent({ params }) {
  const { userId } = await params;
  return <CompatibilityDetailScreen userId={userId} />;
}

export default function CompatibilityDetailPage({ params }) {
  return (
    <Suspense fallback={null}>
      <CompatibilityContent params={params} />
    </Suspense>
  );
}
