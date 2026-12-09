import { Suspense } from "react";
import { PageLoader } from "@/components/app/page-loader";
import { PropertyDetailScreen } from "@/components/listings/property-detail-screen";

export const metadata = { title: "Room details" };

export default function PropertyDetailPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading property…" />}>
      <PropertyDetailScreen />
    </Suspense>
  );
}
