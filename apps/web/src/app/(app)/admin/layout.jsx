import { AdminShell } from "@/components/admin/admin-shell";

export const metadata = {
  title: "Admin moderation",
  robots: { index: false, follow: false },
};

export const instant = false;

export default function AdminLayout({ children }) {
  return <AdminShell>{children}</AdminShell>;
}
