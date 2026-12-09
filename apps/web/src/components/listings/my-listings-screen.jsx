"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  PowerOff,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState, ListSkeleton, PageHeading } from "@/components/matching/states";
import { LoadError } from "@/components/app/load-error";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  deleteListing,
  getMyListings,
  resolveListingImageUrl,
  updateListing,
} from "@/services/listings.service";
import { ROUTES, propertyRoute } from "@/lib/routes";
import { formatEnumLabel, formatINR } from "@/components/listings/listing-card";

const MODERATION_BADGE = {
  PENDING: "bg-amber-100 text-amber-800 border-amber-200",
  APPROVED: "bg-[#279B72]/15 text-[#279B72] border-[#279B72]/30",
  REJECTED: "bg-red-100 text-red-700 border-red-200",
};

const STATUS_BADGE = {
  AVAILABLE: "bg-[#279B72] text-white",
  OCCUPIED: "bg-[#B9A7F5] text-[#20243A]",
  INACTIVE: "bg-[#F5F0EA] text-[#73778A]",
};

export function MyListingsScreen() {
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    monthlyRent: "",
    securityDeposit: "",
    maintenanceCharges: "",
  });

  const resource = useResource(
    `my-listings-${page}`,
    (signal) => getMyListings(page, 12, signal),
  );

  const listings = resource.data?.listings ?? [];
  const pagination = resource.data?.pagination;

  function openEdit(listing) {
    setEditTarget(listing);
    setEditForm({
      title: listing.title ?? "",
      description: listing.description ?? "",
      monthlyRent: String(listing.monthlyRent ?? ""),
      securityDeposit: String(listing.securityDeposit ?? ""),
      maintenanceCharges: String(listing.maintenanceCharges ?? 0),
    });
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editTarget) return;
    setBusyId(editTarget.listingId);
    try {
      const updated = await updateListing(editTarget.listingId, {
        title: editForm.title.trim(),
        description: editForm.description.trim(),
        monthlyRent: Number(editForm.monthlyRent),
        securityDeposit: Number(editForm.securityDeposit),
        maintenanceCharges: Number(editForm.maintenanceCharges || 0),
      });
      resource.setData((prev) =>
        prev
          ? {
              ...prev,
              listings: prev.listings.map((item) =>
                item.listingId === updated.listingId ? { ...item, ...updated } : item,
              ),
            }
          : prev,
      );
      toast.success("Listing updated");
      setEditTarget(null);
    } catch (err) {
      toast.error(err?.message ?? "Failed to update listing");
    } finally {
      setBusyId(null);
    }
  }

  async function handleStatusChange(listing, nextStatus) {
    setBusyId(listing.listingId);
    try {
      const updated = await updateListing(listing.listingId, { status: nextStatus });
      resource.setData((prev) =>
        prev
          ? {
              ...prev,
              listings: prev.listings.map((item) =>
                item.listingId === listing.listingId
                  ? { ...item, ...updated, status: nextStatus }
                  : item,
              ),
            }
          : prev,
      );
      toast.success(`Listing marked ${formatEnumLabel(nextStatus)}`);
    } catch (err) {
      toast.error(err?.message ?? "Failed to update status");
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.listingId);
    try {
      await deleteListing(deleteTarget.listingId);
      resource.setData((prev) =>
        prev
          ? {
              ...prev,
              listings: prev.listings.filter((item) => item.listingId !== deleteTarget.listingId),
            }
          : prev,
      );
      toast.success("Listing deleted");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err?.message ?? "Failed to delete listing");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeading
          eyebrow="Owner dashboard"
          title="My listings"
          subtitle="Manage your posted rooms, availability, and moderation status."
        />
        <Button asChild className="bg-[#FF7058] text-white hover:bg-[#e55e47]">
          <Link href={ROUTES.createListing}>
            <Plus className="mr-1.5 h-4 w-4" />
            Create listing
          </Link>
        </Button>
      </div>

      {resource.status === "loading" && <ListSkeleton count={4} />}

      {resource.status === "error" && (
        <LoadError
          title="Could not load your listings"
          message={errorMessage(resource.error)}
          onRetry={resource.reload}
        />
      )}

      {resource.status === "ready" && listings.length === 0 && (
        <EmptyState
          icon={Building2}
          title="You haven't posted any listings yet"
          body="List a spare room or flatshare to connect with compatible roommates."
          action={
            <Button asChild className="bg-[#FF7058] text-white hover:bg-[#e55e47]">
              <Link href={ROUTES.createListing}>Post your first room</Link>
            </Button>
          }
        />
      )}

      {resource.status === "ready" && listings.length > 0 && (
        <div className="space-y-4">
          {listings.map((listing) => {
            const cover = resolveListingImageUrl(listing.images?.[0]?.imageUrl);
            const busy = busyId === listing.listingId;
            return (
              <div
                key={listing.listingId}
                className="flex flex-col gap-4 rounded-3xl border border-[#20243A]/10 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:p-5"
              >
                <div className="h-28 w-full shrink-0 overflow-hidden rounded-2xl bg-[#F5F0EA] sm:w-40">
                  {cover ? (
                    <img
                      src={cover}
                      alt={listing.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-[#73778A]">
                      No photo
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="outline"
                      className={MODERATION_BADGE[listing.moderationStatus] ?? ""}
                    >
                      {formatEnumLabel(listing.moderationStatus)}
                    </Badge>
                    <Badge className={STATUS_BADGE[listing.status] ?? ""}>
                      {formatEnumLabel(listing.status)}
                    </Badge>
                    <span className="text-xs text-[#73778A]">
                      {listing.createdAt
                        ? `Created ${new Date(listing.createdAt).toLocaleDateString()}`
                        : ""}
                    </span>
                  </div>

                  <h3 className="truncate text-lg font-semibold text-[#20243A]">
                    {listing.title}
                  </h3>
                  <p className="text-sm text-[#73778A]">
                    {listing.locality}, {listing.city} ·{" "}
                    <strong className="text-[#20243A]">
                      {formatINR(listing.monthlyRent)}/mo
                    </strong>
                  </p>

                  {listing.moderationStatus === "REJECTED" && listing.moderationReason && (
                    <p className="rounded-xl bg-red-50 px-3 py-1.5 text-xs text-red-700">
                      Rejection reason: {listing.moderationReason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <Button asChild size="sm" variant="outline">
                    <Link href={propertyRoute(listing.listingId)}>
                      <Eye className="mr-1 h-3.5 w-3.5" />
                      View
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => openEdit(listing)}
                  >
                    <Edit3 className="mr-1 h-3.5 w-3.5" />
                    Edit
                  </Button>
                  {listing.status !== "OCCUPIED" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => handleStatusChange(listing, "OCCUPIED")}
                    >
                      Mark occupied
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => handleStatusChange(listing, "AVAILABLE")}
                    >
                      <CheckCircle2 className="mr-1 h-3.5 w-3.5 text-[#279B72]" />
                      Mark available
                    </Button>
                  )}
                  {listing.status !== "INACTIVE" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => handleStatusChange(listing, "INACTIVE")}
                    >
                      <PowerOff className="mr-1 h-3.5 w-3.5" />
                      Deactivate
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    disabled={busy}
                    onClick={() => setDeleteTarget(listing)}
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </div>
            );
          })}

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

      {/* Edit Dialog */}
      <Dialog open={Boolean(editTarget)} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit listing</DialogTitle>
            <DialogDescription>
              Update your listing details. Major changes may re-trigger moderation review.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                value={editForm.title}
                onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-desc">Description</Label>
              <Textarea
                id="edit-desc"
                rows={4}
                value={editForm.description}
                onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                required
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="edit-rent">Rent (₹)</Label>
                <Input
                  id="edit-rent"
                  type="number"
                  min={500}
                  value={editForm.monthlyRent}
                  onChange={(e) => setEditForm((f) => ({ ...f, monthlyRent: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-deposit">Deposit (₹)</Label>
                <Input
                  id="edit-deposit"
                  type="number"
                  min={0}
                  value={editForm.securityDeposit}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, securityDeposit: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-maint">Maint. (₹)</Label>
                <Input
                  id="edit-maint"
                  type="number"
                  min={0}
                  value={editForm.maintenanceCharges}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, maintenanceCharges: e.target.value }))
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={busyId === editTarget?.listingId}
                className="bg-[#FF7058] text-white hover:bg-[#e55e47]"
              >
                Save changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete listing?</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove &ldquo;{deleteTarget?.title}&rdquo;? This hides the
              listing from discovery.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Keep listing
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busyId === deleteTarget?.listingId}
              onClick={handleConfirmDelete}
            >
              Delete listing
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
