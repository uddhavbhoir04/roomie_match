"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { LoadError } from "@/components/app/load-error";
import { SegmentedControl } from "@/components/forms/segmented-control";
import { EmptyState, ListSkeleton, PageHeading } from "@/components/matching/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useResource } from "@/hooks/use-resource";
import { errorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/roommate-display";
import {
  getAdminAssistedMatchingRequests,
  updateAdminAssistedMatchingRequest,
} from "@/services/admin.service";

const STATUS_TABS = [
  { value: "REQUESTED", label: "Requested" },
  { value: "UNDER_REVIEW", label: "Under review" },
  { value: "SUGGESTED", label: "Suggested" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "ALL", label: "All" },
];

export function AdminAssistedMatchingScreen() {
  const [statusFilter, setStatusFilter] = useState("REQUESTED");
  const [cityFilter, setCityFilter] = useState("");
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState(null);
  const [nextStatus, setNextStatus] = useState("SUGGESTED");
  const [suggestedUserId, setSuggestedUserId] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const resource = useResource(
    `admin-assisted-${statusFilter}-${cityFilter}-${page}`,
    (signal) =>
      getAdminAssistedMatchingRequests({
        page,
        limit: 20,
        status: statusFilter === "ALL" ? undefined : statusFilter,
        city: cityFilter.trim() || undefined,
        signal,
      }),
  );

  const requests = resource.data?.requests ?? [];
  const pagination = resource.data?.pagination;

  function openReview(req) {
    setSelected(req);
    setNextStatus(req.status === "REQUESTED" ? "UNDER_REVIEW" : req.status);
    setSuggestedUserId(req.suggestedUser?.userId ?? "");
    setAdminNotes(req.adminNotes ?? "");
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    try {
      const payload = {
        status: nextStatus,
        adminNotes: adminNotes.trim() || null,
      };
      if (suggestedUserId.trim()) {
        payload.suggestedUserId = suggestedUserId.trim();
      }
      const updated = await updateAdminAssistedMatchingRequest(selected.requestId, payload);
      resource.setData((prev) =>
        prev
          ? {
              ...prev,
              requests: prev.requests.map((r) =>
                r.requestId === updated.requestId ? updated : r,
              ),
            }
          : prev,
      );
      toast.success("Assisted matching request updated");
      setSelected(null);
      resource.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeading
          eyebrow="Admin concierge"
          title="Assisted matching requests"
          subtitle="Review requests, compare compatibility, and suggest eligible roommates without auto-matching."
        />
        <div className="w-full sm:w-56">
          <Input
            aria-label="Filter by city"
            placeholder="Filter by city (e.g. mumbai)"
            value={cityFilter}
            onChange={(e) => {
              setCityFilter(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <SegmentedControl
        options={STATUS_TABS}
        value={statusFilter}
        onChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
      />

      {resource.status === "loading" && <ListSkeleton count={4} />}
      {resource.status === "error" && (
        <LoadError
          title="Could not load assisted matching requests"
          message={errorMessage(resource.error)}
          onRetry={resource.reload}
        />
      )}
      {resource.status === "ready" && requests.length === 0 && (
        <EmptyState
          icon={Sparkles}
          title="No requests in this queue"
          body="There are no assisted matching requests matching the selected filters."
        />
      )}

      {resource.status === "ready" && requests.length > 0 && (
        <div className="space-y-3">
          {requests.map((req) => (
            <div
              key={req.requestId}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-[#20243A]/10 bg-white p-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{req.status}</Badge>
                  {req.preferredCity && (
                    <span className="text-xs font-medium capitalize text-[#73778A]">
                      {req.preferredCity}
                    </span>
                  )}
                  <span className="text-xs text-[#73778A]">{formatDateTime(req.createdAt)}</span>
                </div>
                <p className="font-semibold text-[#20243A]">
                  Requester: {req.requester?.displayName ?? "User"}
                  {req.suggestedUser ? ` → Suggested: ${req.suggestedUser.displayName}` : ""}
                </p>
                {req.notes && <p className="text-sm text-[#73778A]">{req.notes}</p>}
              </div>

              <Button type="button" size="sm" variant="outline" onClick={() => openReview(req)}>
                Review &amp; suggest
              </Button>
            </div>
          ))}

          {pagination && pagination.totalPages > 1 && (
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
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review assisted matching request</DialogTitle>
            <DialogDescription>
              Requester: {selected?.requester?.displayName ?? "User"} · Suggestions require mutual
              acceptance via discovery.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-am-status">Status</Label>
              <select
                id="admin-am-status"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#20243A]/15 bg-[#FFF9F4] px-3 text-sm"
              >
                <option value="UNDER_REVIEW">Under review</option>
                <option value="SUGGESTED">Suggested</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-am-suggest">Suggested user ID (UUID)</Label>
              <Input
                id="admin-am-suggest"
                value={suggestedUserId}
                onChange={(e) => setSuggestedUserId(e.target.value)}
                placeholder="00000000-0000-4000-8000-..."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-am-notes">Admin notes</Label>
              <Textarea
                id="admin-am-notes"
                rows={3}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Notes on compatibility or suggestion rationale..."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSelected(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={busy}
                className="bg-[#FF7058] text-white hover:bg-[#e55e47]"
              >
                Save update
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
