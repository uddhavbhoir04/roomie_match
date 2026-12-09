"use client";

import Link from "next/link";
import { ArrowRight, Flag, RefreshCw, ShieldCheck, Users } from "lucide-react";

import { LoadError } from "@/components/app/load-error";
import { PageLoader } from "@/components/app/page-loader";
import { PageHeading } from "@/components/matching/states";
import { Button } from "@/components/ui/button";
import { useResource } from "@/hooks/use-resource";
import { errorMessage } from "@/lib/api/errors";
import { ROUTES } from "@/lib/routes";
import { getAdminReports, getAdminUsers, getAdminVerifications } from "@/services/admin.service";

export function AdminOverviewScreen() {
  const resource = useResource("admin-overview", async (signal) => {
    const [verifications, reports, users] = await Promise.all([
      getAdminVerifications({ page: 1, limit: 1, status: "PENDING", signal }),
      getAdminReports({ page: 1, limit: 1, status: "OPEN", signal }),
      getAdminUsers({ page: 1, limit: 1, signal }),
    ]);
    return {
      pendingVerifications: verifications.pagination.total,
      openReports: reports.pagination.total,
      totalUsers: users.pagination.total,
    };
  });

  if (resource.status === "loading") return <PageLoader label="Loading admin overview…" />;
  if (resource.status === "error") return <LoadError message={errorMessage(resource.error)} onRetry={resource.reload} />;

  const stats = [
    {
      label: "Pending verifications",
      value: resource.data.pendingVerifications,
      href: ROUTES.adminVerifications,
      icon: ShieldCheck,
      tone: "bg-lavender-tint text-lavender-ink",
    },
    {
      label: "Open reports",
      value: resource.data.openReports,
      href: ROUTES.adminReports,
      icon: Flag,
      tone: "bg-coral-tint text-coral-ink",
    },
    {
      label: "Total users",
      value: resource.data.totalUsers,
      href: ROUTES.adminUsers,
      icon: Users,
      tone: "bg-green-tint text-green-ink",
    },
  ];

  return (
    <div>
      <PageHeading
        title="Admin moderation"
        description="Review identity verification submissions, moderate safety reports, and manage user accounts."
        actions={
          <Button variant="outline" onClick={resource.reload}>
            <RefreshCw data-icon="inline-start" aria-hidden="true" /> Refresh
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="group rounded-3xl bg-white p-6 shadow-soft ring-1 ring-ink/5 transition-shadow hover:shadow-card"
          >
            <div className="flex items-center justify-between">
              <span className={`grid size-11 place-items-center rounded-2xl ${s.tone}`}>
                <s.icon className="size-5" aria-hidden="true" />
              </span>
              <ArrowRight className="size-4 text-ink-soft transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
            <p className="mt-4 font-heading text-3xl font-extrabold text-ink">{s.value}</p>
            <p className="mt-1 text-sm font-medium text-ink-soft">{s.label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
