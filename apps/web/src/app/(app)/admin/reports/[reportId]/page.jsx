import { Suspense } from "react";
import { PageLoader } from "@/components/app/page-loader";
import { AdminReportDetailScreen } from "@/components/admin/admin-reports-screen";

export const metadata = { title: "Admin report details" };

export default function AdminReportDetailPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading report…" />}>
      <AdminReportDetailScreen />
    </Suspense>
  );
}
