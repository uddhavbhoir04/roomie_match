"use client";

import { CheckCircle2, Eye, FileText, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { SegmentedControl } from "@/components/forms/segmented-control";
import { EmptyState, ListSkeleton, PageHeading } from "@/components/matching/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useResource } from "@/hooks/use-resource";
import { errorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/roommate-display";
import {
  fetchAdminVerificationDocumentBlob,
  getAdminVerifications,
  reviewVerification,
} from "@/services/admin.service";

const STATUS_BADGE = {
  PENDING: "lavender",
  APPROVED: "success",
  REJECTED: "coral",
  RESUBMISSION_REQUIRED: "coral",
};

export function AdminVerificationsScreen() {
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  const key = `admin-verifs:${statusFilter}:${page}`;
  const resource = useResource(key, (signal) =>
    getAdminVerifications({
      page,
      limit: 15,
      status: statusFilter === "ALL" ? undefined : statusFilter,
      signal,
    }),
  );

  return (
    <div>
      <PageHeading
        title="Identity verifications"
        description="Review submitted identity documents. Documents are private and audited on view."
        actions={
          <div className="w-full sm:w-80">
            <SegmentedControl
              name="verif-status"
              ariaLabel="Filter verifications by status"
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              options={[
                { value: "PENDING", label: "Pending" },
                { value: "APPROVED", label: "Approved" },
                { value: "REJECTED", label: "Rejected" },
                { value: "ALL", label: "All" },
              ]}
            />
          </div>
        }
      />

      {resource.status === "loading" ? (
        <ListSkeleton label="Loading verifications" />
      ) : resource.status === "error" ? (
        <EmptyState
          icon={RefreshCw}
          title="Could not load verifications"
          actions={
            <Button onClick={resource.reload}>
              <RefreshCw data-icon="inline-start" aria-hidden="true" /> Try again
            </Button>
          }
        >
          <p role="alert">{errorMessage(resource.error)}</p>
        </EmptyState>
      ) : resource.data.verifications.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No verifications in this queue">
          <p>Nothing needs review here right now.</p>
        </EmptyState>
      ) : (
        <>
          <ul className="space-y-3">
            {resource.data.verifications.map((v) => (
              <li
                key={v.verificationId}
                className="flex flex-col justify-between gap-4 rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-base font-bold text-ink">
                      {v.user?.fullName ?? "Unknown user"}
                    </span>
                    <Badge variant={STATUS_BADGE[v.status] ?? "sand"}>{v.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-soft">
                    {v.user?.email} · {v.documentType} · Submitted {formatDateTime(v.submittedAt)}
                  </p>
                  {v.rejectionReason ? (
                    <p className="mt-1 text-xs font-medium text-coral-ink">Reason: {v.rejectionReason}</p>
                  ) : null}
                </div>
                <Button variant="outline" onClick={() => setSelected(v)}>
                  <Eye data-icon="inline-start" aria-hidden="true" /> Review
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

      {selected ? (
        <ReviewVerificationDialog
          verification={selected}
          onClose={() => setSelected(null)}
          onReviewed={() => {
            setSelected(null);
            resource.reload();
          }}
        />
      ) : null}
    </div>
  );
}

function ReviewVerificationDialog({ verification, onClose, onReviewed }) {
  const [docUrl, setDocUrl] = useState(null);
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl = null;
    Promise.resolve().then(() => {
      if (active) setDocLoading(true);
    });
    fetchAdminVerificationDocumentBlob(verification.verificationId)
      .then((blob) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setDocUrl(createdUrl);
      })
      .catch((err) => {
        if (active) setDocError(errorMessage(err));
      })
      .finally(() => {
        if (active) setDocLoading(false);
      });
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [verification.verificationId]);

  async function handleAction(status) {
    if ((status === "REJECTED" || status === "RESUBMISSION_REQUIRED") && !reason.trim()) {
      toast.error("Please enter a reason before rejecting or requesting resubmission.");
      return;
    }
    setSubmitting(true);
    try {
      await reviewVerification(verification.verificationId, {
        status,
        reason: status === "APPROVED" ? null : reason.trim(),
      });
      toast.success(`Verification marked ${status}`);
      onReviewed();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-lg rounded-3xl p-6">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-ink">
            Review verification — {verification.user?.fullName}
          </DialogTitle>
          <DialogDescription className="text-xs text-ink-soft">
            {verification.documentType} · {verification.documentMimeType} · {Math.round(verification.documentSizeBytes / 1024)} KB
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-2xl bg-sand/60 p-4 text-center">
          {docLoading ? (
            <p className="py-6 text-sm text-ink-soft">Loading private document…</p>
          ) : docError ? (
            <p className="py-6 text-sm text-destructive" role="alert">
              {docError}
            </p>
          ) : docUrl && verification.documentMimeType.startsWith("image/") ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={docUrl} alt="Submitted identity document" className="mx-auto max-h-64 rounded-xl object-contain" />
          ) : docUrl ? (
            <a
              href={docUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-semibold text-coral-ink underline"
            >
              <FileText className="size-4" aria-hidden="true" /> Open PDF document
            </a>
          ) : null}
        </div>

        {verification.status === "PENDING" ? (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="review-reason">Rejection / resubmission reason (required if not approving)</Label>
              <Textarea
                id="review-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. The submitted document is not readable."
              />
            </div>
            <DialogFooter className="flex-wrap gap-2 sm:justify-between">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={submitting}
                  onClick={() => void handleAction("RESUBMISSION_REQUIRED")}
                >
                  Request resubmission
                </Button>
                <Button
                  type="button"
                  variant="dark"
                  disabled={submitting}
                  onClick={() => void handleAction("REJECTED")}
                >
                  <XCircle data-icon="inline-start" aria-hidden="true" /> Reject
                </Button>
              </div>
              <Button type="button" disabled={submitting} onClick={() => void handleAction("APPROVED")}>
                <CheckCircle2 data-icon="inline-start" aria-hidden="true" /> Approve
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
