import { Suspense } from "react";
import { PageLoader } from "@/components/app/page-loader";
import { AdminUserDetailScreen } from "@/components/admin/admin-users-screen";

export const metadata = { title: "Admin user details" };

export default function AdminUserDetailPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading user…" />}>
      <AdminUserDetailScreen />
    </Suspense>
  );
}
