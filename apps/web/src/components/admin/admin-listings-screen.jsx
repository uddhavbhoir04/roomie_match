"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, Check, Flag, ShieldAlert, X } from "lucide-react";
import { toast } from "sonner";
import { SegmentedControl } from "@/components/forms/segmented-control";
import { EmptyState, ListSkeleton, PageHeading } from "@/components/matching/states";
import { LoadError } from "@/components/app/load-error";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useResource } from "@/hooks/use-resource";
import { errorMessage } from "@/lib/api/errors";
import {
  getAdminListingReports,
  getAdminListings,
  moderateAdminListing,
  updateAdminListingReportStatus,
} from "@/services/admin.service";
import { formatDateTime } from "@/lib/roommate-display";
import { propertyRoute } from "@/lib/routes";
import { formatEnumLabel, formatINR } from "@/components/listings/listing-card";

const MODERATION_TABS = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ALL", label: "All" },
];

const VIEW_TABS = [
  { value: "listings", label: "Listings" },
  { value: "reports", label: "Listing Reports" },
];

const REPORT_TABS = [
  { value: "OPEN", label: "Open" },
  { value: "UNDER_REVIEW", label: "Under review" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "DISMISSED", label: "Dismissed" },
];

export function AdminListingsScreen() {
  const [view, setView] = useState("listings");
  const [modFilter, setModFilter] = useState("PENDING");
  const [reportFilter, setReportFilter] = useState("OPEN");
  const [page, setPage] = useState(1);
  const [reportPage, setReportPage] = useState(1);

  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewAction, setReviewAction] = useState("APPROVE");
  const [reviewReason, setReviewReason] = useState("");
  const [busy, setBusy] = useState(false);

  const [reportTarget, setReportTarget] = useState(null);
  const [nextReportStatus, setNextReportStatus] = useState("RESOLVED");
  const [resolutionNotes, setResolutionNotes] = useState("");

  const listingsResource = useResource(
    view === "listings" ? `admin-listings-${modFilter}-${page}` : null,
    (signal) =>
      getAdminListings({
        page,
        limit: 20,
        moderationStatus: modFilter === "ALL" ? undefined : modFilter,
        signal,
      }),
  );

  const reportsResource = useResource(
    view === "reports" ? `admin-listing-reports-${reportFilter}-${reportPage}` : null,
    (signal) =>
      getAdminListingReports({
        page: reportPage,
        limit: 20,
        status: reportFilter,
        signal,
      }),
  );

  const listings = listingsResource.data?.listings ?? [];
  const listingsPagination = listingsResource.data?.pagination;
  const reports = reportsResource.data?.reports ?? [];
  const reportsPagination = reportsResource.data?.pagination;

  function openReview(listing, defaultAction = "APPROVE") {
    setReviewTarget(listing);
    setReviewAction(defaultAction);
    setReviewReason("");
  }

  async function handleSubmitModeration(e) {
    e.preventDefault();
    if (!reviewTarget) return;
    if ((reviewAction === "REJECT" || reviewAction === "SUSPEND") && !reviewReason.trim()) {
      toast.error("Please provide a reason for rejection or suspension");
      return;
    }

    setBusy(true);
    try {
      const updated = await moderateAdminListing(reviewTarget.listingId, {
        action: reviewAction,
        reason: reviewReason.trim() || undefined,
      });
      listingsResource.setData((prev) =>
        prev
          ? {
              ...prev,
              listings: prev.listings.map((item) =>
                item.listingId === reviewTarget.listingId ? { ...item, ...updated } : item,
              ),
            }
          : prev,
      );
      toast.success(`Listing ${reviewAction.toLowerCase()}d`);
      setReviewTarget(null);
      listingsResource.reload();
    } catch (err) {
      toast.error(err?.message ?? "Moderation action failed");
    } finally {
      setBusy(false);
    }
  }

  function openReportDialog(report, status = "RESOLVED") {
    setReportTarget(report);
    setNextReportStatus(status);
    setResolutionNotes("");
  }

  async function handleSubmitReportStatus(e) {
    e.preventDefault();
    if (!reportTarget) return;
    setBusy(true);
    try {
      await updateAdminListingReportStatus(reportTarget.id, {
        status: nextReportStatus,
        resolutionNotes: resolutionNotes.trim() || undefined,
      });
      toast.success("Listing report updated");
      setReportTarget(null);
      reportsResource.reload();
    } catch (err) {
      toast.error(err?.message ?? "Failed to update report");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <PageHeading
            eyebrow="Admin moderation"
            title="Property listings"
            subtitle="Review submitted rooms and handle listing safety reports."
          />
          <SegmentedControl
            options={VIEW_TABS}
            value={view}
            onChange={(val) => setView(val)}
          />
        </div>

        {view === "listings" ? (
          <div className="space-y-4">
            <SegmentedControl
              options={MODERATION_TABS}
              value={modFilter}
              onChange={(val) => {
                setModFilter(val);
                setPage(1);
              }}
            />

            {listingsResource.status === "loading" && <ListSkeleton count={4} />}
            {listingsResource.status === "error" && (
              <LoadError
                title="Could not load admin listings"
                message={errorMessage(listingsResource.error)}
                onRetry={listingsResource.reload}
              />
            )}
            {listingsResource.status === "ready" && listings.length === 0 && (
              <EmptyState
                icon={Building2}
                title="No listings in this queue"
                body="There are no property listings matching the selected moderation filter."
              />
            )}

            {listingsResource.status === "ready" && listings.length > 0 && (
              <div className="space-y-3">
                {listings.map((listing) => (
                  <div
                    key={listing.listingId}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-[#20243A]/10 bg-white p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{formatEnumLabel(listing.moderationStatus)}</Badge>
                        <Badge variant="secondary">{formatEnumLabel(listing.status)}</Badge>
                        {listing.createdAt && (
                          <span className="text-xs text-[#73778A]">
                            {formatDateTime(listing.createdAt)}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-[#20243A]">{listing.title}</h3>
                      <p className="text-sm text-[#73778A]">
                        Owner: <strong className="text-[#20243A]">{listing.owner?.displayName ?? "Owner"}</strong>{" "}
                        · {listing.locality}, {listing.city} ·{" "}
                        <strong className="text-[#20243A]">{formatINR(listing.monthlyRent)}/mo</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link href={propertyRoute(listing.listingId)}>Inspect</Link>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="bg-[#279B72] text-white hover:bg-[#1f805e]"
                        onClick={() => openReview(listing, "APPROVE")}
                      >
                        <Check className="mr-1 h-3.5 w-3.5" />
                        Approve
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => openReview(listing, "REJECT")}
                      >
                        <X className="mr-1 h-3.5 w-3.5" />
                        Reject
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-amber-700 hover:bg-amber-50"
                        onClick={() => openReview(listing, "SUSPEND")}
                      >
                        <ShieldAlert className="mr-1 h-3.5 w-3.5" />
                        Suspend
                      </Button>
                    </div>
                  </div>
                ))}

                {listingsPagination && listingsPagination.totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-[#73778A]">
                      Page {listingsPagination.page} of {listingsPagination.totalPages}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={page >= listingsPagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <SegmentedControl
              options={REPORT_TABS}
              value={reportFilter}
              onChange={(val) => {
                setReportFilter(val);
                setReportPage(1);
              }}
            />

            {reportsResource.status === "loading" && <ListSkeleton count={4} />}
            {reportsResource.status === "error" && (
              <LoadError
                title="Could not load listing reports"
                message={errorMessage(reportsResource.error)}
                onRetry={reportsResource.reload}
              />
            )}
            {reportsResource.status === "ready" && reports.length === 0 && (
              <EmptyState
                icon={Flag}
                title="No listing reports"
                body="No property reports match the selected status."
              />
            )}
            {reportsResource.status === "ready" && reports.length > 0 && (
              <div className="space-y-3">
                {reports.map((report) => (
                  <div
                    key={report.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-[#20243A]/10 bg-white p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{formatEnumLabel(report.reason)}</Badge>
                        <Badge variant="secondary">{formatEnumLabel(report.status)}</Badge>
                        <span className="text-xs text-[#73778A]">
                          Listing #{report.listingId}
                          {report.listing?.title ? ` · ${report.listing.title}` : ""}
                        </span>
                      </div>
                      {report.description && (
                        <p className="text-sm text-[#20243A]">{report.description}</p>
                      )}
                      {report.createdAt && (
                        <p className="text-xs text-[#73778A]">
                          Reported {formatDateTime(report.createdAt)}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openReportDialog(report, "RESOLVED")}
                      >
                        Resolve
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => openReportDialog(report, "DISMISSED")}
                      >
                        Dismiss
                      </Button>
                    </div>
                  </div>
                ))}

                {reportsPagination && reportsPagination.totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={reportPage <= 1}
                      onClick={() => setReportPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-[#73778A]">
                      Page {reportsPagination.page} of {reportsPagination.totalPages}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={reportPage >= reportsPagination.totalPages}
                      onClick={() => setReportPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Moderation Dialog */}
      <Dialog open={Boolean(reviewTarget)} onOpenChange={(open) => !open && setReviewTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reviewAction === "APPROVE"
                ? "Approve listing"
                : reviewAction === "REJECT"
                  ? "Reject listing"
                  : "Suspend listing"}
            </DialogTitle>
            <DialogDescription>
              {reviewTarget?.title} ({reviewTarget?.locality}, {reviewTarget?.city})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitModeration} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="mod-action">Action</Label>
              <select
                id="mod-action"
                value={reviewAction}
                onChange={(e) => setReviewAction(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#20243A]/15 bg-[#FFF9F4] px-3 text-sm text-[#20243A]"
              >
                <option value="APPROVE">Approve</option>
                <option value="REJECT">Reject</option>
                <option value="SUSPEND">Suspend</option>
              </select>
            </div>
            {(reviewAction === "REJECT" || reviewAction === "SUSPEND") && (
              <div className="space-y-1.5">
                <Label htmlFor="mod-reason">Reason</Label>
                <Textarea
                  id="mod-reason"
                  rows={3}
                  placeholder="Provide a clear reason for the listing owner..."
                  value={reviewReason}
                  onChange={(e) => setReviewReason(e.target.value)}
                  required
                />
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReviewTarget(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={busy}
                className={
                  reviewAction === "APPROVE"
                    ? "bg-[#279B72] text-white hover:bg-[#1f805e]"
                    : "bg-[#FF7058] text-white hover:bg-[#e55e47]"
                }
              >
                Confirm {reviewAction.toLowerCase()}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Report Status Dialog */}
      <Dialog open={Boolean(reportTarget)} onOpenChange={(open) => !open && setReportTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update listing report</DialogTitle>
            <DialogDescription>
              Report #{reportTarget?.id} — {formatEnumLabel(reportTarget?.reason)}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitReportStatus} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="report-status-select">Status</Label>
              <select
                id="report-status-select"
                value={nextReportStatus}
                onChange={(e) => setNextReportStatus(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#20243A]/15 bg-[#FFF9F4] px-3 text-sm text-[#20243A]"
              >
                <option value="UNDER_REVIEW">Under review</option>
                <option value="RESOLVED">Resolved</option>
                <option value="DISMISSED">Dismissed</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="report-notes">Resolution notes (optional)</Label>
              <Textarea
                id="report-notes"
                rows={3}
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder="Record moderation action taken..."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReportTarget(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={busy}
                className="bg-[#FF7058] text-white hover:bg-[#e55e47]"
              >
                Update report
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
