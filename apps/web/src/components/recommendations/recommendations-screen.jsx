"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  Heart,
  MapPin,
  SlidersHorizontal,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState, ListSkeleton, PageHeading } from "@/components/matching/states";
import { LoadError } from "@/components/app/load-error";
import { UserAvatar } from "@/components/app/user-avatar";
import { CompatibilityRing } from "@/components/roommate/compatibility-ring";
import { VerifiedBadge } from "@/components/roommate/verified-badge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
import { budgetText, formatDate } from "@/lib/summaries";
import { profileRoute, recommendationDetailRoute } from "@/lib/routes";
import { sendDiscoveryAction } from "@/services/discovery.service";
import {
  getRecommendations,
  submitRecommendationFeedback,
} from "@/services/recommendations.service";
import { saveProfile } from "@/services/saved-profiles.service";
import { FEEDBACK_REASONS } from "@/schemas/recommendations";

const EMPTY_FILTERS = {
  city: "",
  locality: "",
  minCompatibility: "",
  minBudget: "",
  maxBudget: "",
  moveInDate: "",
  smokingHabit: "",
  drinkingHabit: "",
  petPreference: "",
  cleaningFrequency: "",
  sleepTime: "",
};

export function RecommendationsScreen() {
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [savedIds, setSavedIds] = useState(() => new Set());
  const [reasonTarget, setReasonTarget] = useState(null);
  const [selectedReason, setSelectedReason] = useState("LOCATION_TOO_FAR");

  const queryKey = `recommendations-${page}-${JSON.stringify(applied)}`;
  const resource = useResource(queryKey, (signal) =>
    getRecommendations(applied, page, 12, signal),
  );

  const items = resource.data?.recommendations ?? [];
  const pagination = resource.data?.pagination;

  function applyFilters(e) {
    e.preventDefault();
    setPage(1);
    setApplied({ ...draft });
  }

  function clearFilters() {
    setDraft(EMPTY_FILTERS);
    setApplied(EMPTY_FILTERS);
    setPage(1);
  }

  async function handleAction(userId, action) {
    setBusyId(userId);
    try {
      const res = await sendDiscoveryAction(userId, action);
      if (res.isMatch) {
        toast.success("It's a mutual match! You can now chat.");
      } else {
        toast.success(action === "LIKE" ? "Profile liked" : "Profile passed");
      }
      resource.setData((prev) =>
        prev
          ? {
              ...prev,
              recommendations: prev.recommendations.filter((r) => r.profile.userId !== userId),
            }
          : prev,
      );
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleSave(userId) {
    setBusyId(userId);
    try {
      await saveProfile(userId);
      setSavedIds((prev) => new Set([...prev, userId]));
      toast.success("Profile saved");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleFeedback(userId, feedback, reason = null) {
    setBusyId(userId);
    try {
      const res = await submitRecommendationFeedback({ targetUserId: userId, feedback, reason });
      resource.setData((prev) =>
        prev
          ? {
              ...prev,
              recommendations: prev.recommendations.map((item) =>
                item.profile.userId === userId ? { ...item, feedback: res.feedback } : item,
              ),
            }
          : prev,
      );
      toast.success("Feedback recorded");
      setReasonTarget(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="container-page max-w-6xl space-y-6 py-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeading
          eyebrow="Smart matching"
          title="Recommended roommates"
          subtitle="Ranked by mutual lifestyle compatibility, budget overlap, and move-in alignment."
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => setFiltersOpen((o) => !o)}
          aria-expanded={filtersOpen}
        >
          <SlidersHorizontal className="mr-1.5 h-4 w-4" />
          Filters
        </Button>
      </div>

      {filtersOpen && (
        <form
          onSubmit={applyFilters}
          className="rounded-3xl border border-[#20243A]/10 bg-white p-5 shadow-sm space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="rec-city">City</Label>
              <Input
                id="rec-city"
                placeholder="mumbai"
                value={draft.city}
                onChange={(e) => setDraft((f) => ({ ...f, city: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rec-locality">Locality</Label>
              <Input
                id="rec-locality"
                placeholder="powai"
                value={draft.locality}
                onChange={(e) => setDraft((f) => ({ ...f, locality: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rec-min-compat">Min compatibility (%)</Label>
              <Input
                id="rec-min-compat"
                type="number"
                min={0}
                max={100}
                placeholder="70"
                value={draft.minCompatibility}
                onChange={(e) => setDraft((f) => ({ ...f, minCompatibility: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rec-move-in">Move-in date</Label>
              <Input
                id="rec-move-in"
                type="date"
                value={draft.moveInDate}
                onChange={(e) => setDraft((f) => ({ ...f, moveInDate: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rec-min-budget">Min budget (₹)</Label>
              <Input
                id="rec-min-budget"
                type="number"
                min={0}
                value={draft.minBudget}
                onChange={(e) => setDraft((f) => ({ ...f, minBudget: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rec-max-budget">Max budget (₹)</Label>
              <Input
                id="rec-max-budget"
                type="number"
                min={0}
                value={draft.maxBudget}
                onChange={(e) => setDraft((f) => ({ ...f, maxBudget: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rec-smoking">Smoking</Label>
              <select
                id="rec-smoking"
                value={draft.smokingHabit}
                onChange={(e) => setDraft((f) => ({ ...f, smokingHabit: e.target.value }))}
                className="h-10 w-full rounded-xl border border-[#20243A]/15 bg-[#FFF9F4] px-3 text-sm"
              >
                <option value="">Any</option>
                <option value="never">Never</option>
                <option value="outside_only">Outside only</option>
                <option value="occasionally">Occasionally</option>
                <option value="regularly">Regularly</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rec-pets">Pets</Label>
              <select
                id="rec-pets"
                value={draft.petPreference}
                onChange={(e) => setDraft((f) => ({ ...f, petPreference: e.target.value }))}
                className="h-10 w-full rounded-xl border border-[#20243A]/15 bg-[#FFF9F4] px-3 text-sm"
              >
                <option value="">Any</option>
                <option value="no_pets">No pets</option>
                <option value="ok_with_pets">OK with pets</option>
                <option value="love_pets">Love pets</option>
                <option value="have_pets">Have pets</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button type="button" variant="ghost" onClick={clearFilters}>
              Clear filters
            </Button>
            <Button type="submit" className="bg-[#FF7058] text-white hover:bg-[#e55e47]">
              Apply filters
            </Button>
          </div>
        </form>
      )}

      {resource.status === "loading" && <ListSkeleton count={4} />}

      {resource.status === "error" && (
        <LoadError
          title="Could not load recommendations"
          message={errorMessage(resource.error)}
          onRetry={resource.reload}
        />
      )}

      {resource.status === "ready" && items.length === 0 && (
        <EmptyState
          icon={Sparkles}
          title="No matching recommendations right now"
          body="Try broadening your filters or check back as new roommates join."
          action={
            <Button type="button" variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      )}

      {resource.status === "ready" && items.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2">
          {items.map((item) => {
            const p = item.profile;
            const busy = busyId === p.userId;
            const isSaved = savedIds.has(p.userId);
            return (
              <article
                key={p.userId}
                className="flex flex-col justify-between rounded-3xl border border-[#20243A]/10 bg-white p-5 shadow-sm"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <UserAvatar
                        name={p.displayName}
                        src={p.profileImage}
                        className="size-14 text-base"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h2 className="text-lg font-bold text-[#20243A]">
                            {p.displayName}
                            {p.age ? `, ${p.age}` : ""}
                          </h2>
                          {p.isIdentityVerified === true ? <VerifiedBadge /> : null}
                        </div>
                        {p.occupation && (
                          <p className="text-sm text-[#73778A]">{p.occupation}</p>
                        )}
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-[#73778A] capitalize">
                          <MapPin className="h-3.5 w-3.5 text-[#FF7058]" />
                          {p.preferredLocalities?.slice(0, 2).join(", ") || "Flexible"} ·{" "}
                          {p.city || "City unset"}
                        </p>
                      </div>
                    </div>

                    <CompatibilityRing value={item.compatibilityScore} size={64} label="compatibility" />
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <Badge variant="secondary" className="bg-[#F5F0EA] text-[#20243A]">
                      {budgetText(p.budgetMin, p.budgetMax)}/mo
                    </Badge>
                    {p.moveInDate && (
                      <Badge variant="outline">Move-in {formatDate(p.moveInDate)}</Badge>
                    )}
                  </div>

                  <p className="text-sm text-[#20243A]">{item.explanation}</p>

                  {item.strengths.length > 0 && (
                    <ul className="space-y-1">
                      {item.strengths.slice(0, 3).map((s) => (
                        <li
                          key={s}
                          className="flex items-center gap-1.5 text-xs font-medium text-[#279B72]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          {s}
                        </li>
                      ))}
                    </ul>
                  )}

                  {item.potentialConflicts.length > 0 && (
                    <p className="rounded-xl bg-[#FFF9F4] px-3 py-2 text-xs text-[#73778A]">
                      Note: {item.potentialConflicts[0]}
                    </p>
                  )}
                </div>

                <div className="mt-5 space-y-3 border-t border-[#20243A]/10 pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={() => handleAction(p.userId, "LIKE")}
                      className="bg-[#FF7058] text-white hover:bg-[#e55e47]"
                    >
                      <Heart className="mr-1 h-3.5 w-3.5" />
                      Like
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => handleAction(p.userId, "PASS")}
                    >
                      <X className="mr-1 h-3.5 w-3.5" />
                      Pass
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy || isSaved}
                      onClick={() => handleSave(p.userId)}
                    >
                      <Bookmark className={`mr-1 h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
                      {isSaved ? "Saved" : "Save"}
                    </Button>
                    <Button asChild size="sm" variant="ghost">
                      <Link href={recommendationDetailRoute(p.userId)}>Compare</Link>
                    </Button>
                    <Button asChild size="sm" variant="ghost">
                      <Link href={profileRoute(p.userId)}>View profile</Link>
                    </Button>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#73778A]">
                    <span>Was this recommendation helpful?</span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant={item.feedback === "RELEVANT" ? "secondary" : "ghost"}
                        className="h-7 px-2 text-xs"
                        disabled={busy}
                        onClick={() => handleFeedback(p.userId, "RELEVANT")}
                        aria-label={`Mark ${p.displayName} relevant`}
                      >
                        <ThumbsUp className="mr-1 h-3 w-3" />
                        Relevant
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={item.feedback === "NOT_RELEVANT" ? "secondary" : "ghost"}
                        className="h-7 px-2 text-xs"
                        disabled={busy}
                        onClick={() => {
                          setReasonTarget(p);
                          setSelectedReason("LOCATION_TOO_FAR");
                        }}
                        aria-label={`Mark ${p.displayName} not relevant`}
                      >
                        <ThumbsDown className="mr-1 h-3 w-3" />
                        Not relevant
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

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

      <Dialog open={Boolean(reasonTarget)} onOpenChange={(open) => !open && setReasonTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Why wasn&apos;t this relevant?</DialogTitle>
            <DialogDescription>
              Optional feedback helps improve future ranking without overriding your non-negotiables.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label htmlFor="feedback-reason">Reason</Label>
            <select
              id="feedback-reason"
              value={selectedReason}
              onChange={(e) => setSelectedReason(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#20243A]/15 bg-[#FFF9F4] px-3 text-sm"
            >
              {FEEDBACK_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setReasonTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => handleFeedback(reasonTarget.userId, "NOT_RELEVANT", selectedReason)}
              className="bg-[#FF7058] text-white hover:bg-[#e55e47]"
            >
              Submit feedback
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
