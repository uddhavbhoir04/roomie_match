"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Flag, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { LoadError } from "@/components/app/load-error";
import { PageLoader } from "@/components/app/page-loader";
import { SegmentedControl } from "@/components/forms/segmented-control";
import { EmptyState, ListSkeleton, PageHeading } from "@/components/matching/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useResource } from "@/hooks/use-resource";
import { errorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/roommate-display";
import { adminReportRoute, adminUserRoute, ROUTES } from "@/lib/routes";
import { getAdminReport, getAdminReports, updateAdminReportStatus } from "@/services/admin.service";

const REPORT_STATUSES = ["OPEN", "UNDER_REVIEW", "RESOLVED", "DISMISSED"];

export function AdminReportsScreen() {
  const [statusFilter, setStatusFilter] = useState("OPEN");
  const [page, setPage] = useState(1);

  const resource = useResource(`admin-reports:${statusFilter}:${page}`, (signal) =>
    getAdminReports({
      page,
      limit: 15,
      status: statusFilter === "ALL" ? undefined : statusFilter,
      signal,
    }),
  );

  return (
    <div>
      <PageHeading
        title="Safety reports"
        description="Review user-submitted safety reports and record moderation actions."
        actions={
          <div className="w-full sm:w-88">
            <SegmentedControl
              name="report-status"
              ariaLabel="Filter reports by status"
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              options={[
                { value: "OPEN", label: "Open" },
                { value: "UNDER_REVIEW", label: "Reviewing" },
                { value: "RESOLVED", label: "Resolved" },
                { value: "ALL", label: "All" },
              ]}
            />
          </div>
        }
      />

      {resource.status === "loading" ? (
        <ListSkeleton label="Loading reports" />
      ) : resource.status === "error" ? (
        <EmptyState
          icon={RefreshCw}
          title="Could not load reports"
          actions={
            <Button onClick={resource.reload}>
              <RefreshCw data-icon="inline-start" aria-hidden="true" /> Try again
            </Button>
          }
        >
          <p role="alert">{errorMessage(resource.error)}</p>
        </EmptyState>
      ) : resource.data.reports.length === 0 ? (
        <EmptyState icon={Flag} title="No reports in this queue">
          <p>All caught up here.</p>
        </EmptyState>
      ) : (
        <>
          <ul className="space-y-3">
            {resource.data.reports.map((r) => (
              <li
                key={r.reportId}
                className="flex flex-col justify-between gap-4 rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-base font-bold text-ink">
                      {r.reportedUser?.fullName ?? "Unknown user"}
                    </span>
                    <Badge variant={r.status === "OPEN" ? "coral" : "sand"}>{r.status}</Badge>
                    <Badge variant="lavender">{r.reason}</Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{r.description}</p>
                  <p className="mt-1 text-xs text-ink-soft">
                    Report #{r.reportId.slice(0, 8)} · Submitted {formatDateTime(r.createdAt)}
                  </p>
                </div>
                <Button asChild variant="outline">
                  <Link href={adminReportRoute(r.reportId)}>Inspect</Link>
                </Button>
              </li>
            ))}
          </ul>

          {resource.data.pagination.totalPages > 1 ? (
            <div className="mt-5 flex items-center justify-between">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span className="text-sm text-ink-soft">
                Page {page} of {resource.data.pagination.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={page >= resource.data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

export function AdminReportDetailScreen() {
  const { reportId } = useParams();
  const resource = useResource(reportId, (signal) => getAdminReport(reportId, signal));
  const [status, setStatus] = useState("");
  const [moderationAction, setModerationAction] = useState("");
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [saving, setSaving] = useState(false);

  if (resource.status === "loading") return <PageLoader label="Loading report…" />;
  if (resource.status === "error") return <LoadError message={errorMessage(resource.error)} onRetry={resource.reload} />;

  const report = resource.data;
  const activeStatus = status || report.status;

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateAdminReportStatus(report.reportId, {
        status: activeStatus,
        moderationAction: moderationAction.trim() || null,
        resolutionNotes: resolutionNotes.trim() || null,
      });
      resource.setData(() => updated);
      toast.success("Report status updated");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <Link href={ROUTES.adminReports} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to reports
      </Link>

      <section className="rounded-3xl bg-white p-6 shadow-soft ring-1 ring-ink/5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-heading text-2xl font-extrabold text-ink">Report details</h1>
          <Badge variant={report.status === "OPEN" ? "coral" : "sand"}>{report.status}</Badge>
        </div>

        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-ink-soft">Reported user</dt>
            <dd className="font-semibold text-ink">
              {report.reportedUser ? (
                <Link href={adminUserRoute(report.reportedUser.userId)} className="text-coral-ink underline">
                  {report.reportedUser.fullName} ({report.reportedUser.accountStatus})
                </Link>
              ) : (
                "Unknown"
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">Reason</dt>
            <dd className="font-semibold text-ink">{report.reason}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">Submitted</dt>
            <dd className="font-semibold text-ink">{formatDateTime(report.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">Reporter (admin-only)</dt>
            <dd className="font-semibold text-ink">{report.reporter?.fullName ?? "Unknown"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-ink-soft">Description</dt>
            <dd className="mt-1 whitespace-pre-wrap rounded-2xl bg-sand/50 p-3 text-ink">{report.description}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-3xl bg-white p-6 shadow-soft ring-1 ring-ink/5">
        <h2 className="font-heading text-lg font-bold text-ink">Update moderation status</h2>
        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="rep-status">Status</Label>
            <select
              id="rep-status"
              value={activeStatus}
              onChange={(e) => setStatus(e.target.value)}
              className="flex h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-ink"
            >
              {REPORT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rep-action">Moderation action (optional)</Label>
            <Input
              id="rep-action"
              value={moderationAction || report.moderationAction || ""}
              onChange={(e) => setModerationAction(e.target.value)}
              placeholder="e.g. WARNING_ISSUED, ACCOUNT_SUSPENDED"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rep-notes">Resolution notes (optional)</Label>
            <Textarea
              id="rep-notes"
              rows={3}
              value={resolutionNotes || report.resolutionNotes || ""}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="Internal moderation notes…"
            />
          </div>
          <Button type="submit" size="lg" disabled={saving}>
            {saving ? "Saving…" : "Save moderation update"}
          </Button>
        </form>
      </section>
    </div>
  );
}
