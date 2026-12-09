"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, RefreshCw, Search, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { LoadError } from "@/components/app/load-error";
import { PageLoader } from "@/components/app/page-loader";
import { EmptyState, ListSkeleton, PageHeading } from "@/components/matching/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useResource } from "@/hooks/use-resource";
import { errorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/roommate-display";
import { adminUserRoute, ROUTES } from "@/lib/routes";
import { getAdminUser, getAdminUsers, updateAdminUserStatus } from "@/services/admin.service";

export function AdminUsersScreen() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const resource = useResource(`admin-users:${page}:${search}`, (signal) =>
    getAdminUsers({ page, limit: 15, search: search.trim() || undefined, signal }),
  );

  return (
    <div>
      <PageHeading
        title="Users"
        description="View registered accounts, verification status, and manage account access."
      />

      <div className="mb-5 max-w-md">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
          <Input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name or email…"
            aria-label="Search users"
            className="h-11 rounded-2xl bg-white pl-10"
          />
        </div>
      </div>

      {resource.status === "loading" ? (
        <ListSkeleton label="Loading users" />
      ) : resource.status === "error" ? (
        <EmptyState
          icon={RefreshCw}
          title="Could not load users"
          actions={
            <Button onClick={resource.reload}>
              <RefreshCw data-icon="inline-start" aria-hidden="true" /> Try again
            </Button>
          }
        >
          <p role="alert">{errorMessage(resource.error)}</p>
        </EmptyState>
      ) : resource.data.users.length === 0 ? (
        <EmptyState icon={Users} title="No users found">
          <p>Try clearing the search filter.</p>
        </EmptyState>
      ) : (
        <>
          <ul className="space-y-3">
            {resource.data.users.map((u) => (
              <li
                key={u.userId}
                className="flex flex-col justify-between gap-4 rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-base font-bold text-ink">{u.fullName}</span>
                    <Badge variant={u.accountStatus === "ACTIVE" ? "success" : "coral"}>{u.accountStatus}</Badge>
                    <Badge variant="sand">{u.role}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-soft">
                    {u.email} · {u.isEmailVerified ? "Email verified" : "Email unverified"} · Joined {formatDateTime(u.createdAt)}
                  </p>
                </div>
                <Button asChild variant="outline">
                  <Link href={adminUserRoute(u.userId)}>Manage</Link>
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

export function AdminUserDetailScreen() {
  const { userId } = useParams();
  const resource = useResource(userId, (signal) => getAdminUser(userId, signal));
  const [pendingAction, setPendingAction] = useState(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (resource.status === "loading") return <PageLoader label="Loading user…" />;
  if (resource.status === "error") return <LoadError message={errorMessage(resource.error)} onRetry={resource.reload} />;

  const u = resource.data;

  async function confirmStatusChange() {
    if (!pendingAction) return;
    if ((pendingAction === "SUSPENDED" || pendingAction === "DEACTIVATED") && !reason.trim()) {
      toast.error("Please provide a reason for suspending or deactivating this account.");
      return;
    }
    setSubmitting(true);
    try {
      const updated = await updateAdminUserStatus(u.userId, {
        status: pendingAction,
        reason: pendingAction === "ACTIVE" ? null : reason.trim(),
      });
      resource.setData(() => updated);
      setPendingAction(null);
      setReason("");
      toast.success(`Account status updated to ${updated.accountStatus}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Link href={ROUTES.adminUsers} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to users
      </Link>

      <section className="rounded-3xl bg-white p-6 shadow-soft ring-1 ring-ink/5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-heading text-2xl font-extrabold text-ink">{u.fullName}</h1>
          <Badge variant={u.accountStatus === "ACTIVE" ? "success" : "coral"}>{u.accountStatus}</Badge>
        </div>

        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-ink-soft">Email</dt>
            <dd className="font-semibold text-ink">{u.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">Role</dt>
            <dd className="font-semibold text-ink">{u.role}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">Email verification</dt>
            <dd className="font-semibold text-ink">{u.isEmailVerified ? "Verified" : "Unverified"}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">Registered</dt>
            <dd className="font-semibold text-ink">{formatDateTime(u.createdAt)}</dd>
          </div>
          {u.statusReason ? (
            <div className="sm:col-span-2">
              <dt className="text-xs text-coral-ink">Status reason</dt>
              <dd className="font-medium text-ink">{u.statusReason}</dd>
            </div>
          ) : null}
        </dl>

        <div className="mt-6 flex flex-wrap gap-2.5 border-t border-border pt-5">
          {u.accountStatus !== "ACTIVE" ? (
            <Button onClick={() => setPendingAction("ACTIVE")}>Reactivate account</Button>
          ) : null}
          {u.accountStatus !== "SUSPENDED" ? (
            <Button variant="dark" onClick={() => setPendingAction("SUSPENDED")}>
              Suspend user
            </Button>
          ) : null}
          {u.accountStatus !== "DEACTIVATED" ? (
            <Button variant="outline" onClick={() => setPendingAction("DEACTIVATED")}>
              Deactivate user
            </Button>
          ) : null}
        </div>
      </section>

      <Dialog open={pendingAction !== null} onOpenChange={(open) => (!open ? setPendingAction(null) : undefined)}>
        <DialogContent className="rounded-3xl p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-ink">
              Confirm status change: {pendingAction}
            </DialogTitle>
            <DialogDescription className="text-sm text-ink-soft">
              Historical records are preserved. Suspending or deactivating revokes active sessions immediately.
            </DialogDescription>
          </DialogHeader>
          {pendingAction && pendingAction !== "ACTIVE" ? (
            <div className="space-y-1.5">
              <Label htmlFor="status-reason">Reason</Label>
              <Textarea
                id="status-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason for moderation action…"
              />
            </div>
          ) : null}
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={() => setPendingAction(null)}>
              Cancel
            </Button>
            <Button variant="dark" disabled={submitting} onClick={confirmStatusChange}>
              {submitting ? "Updating…" : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
