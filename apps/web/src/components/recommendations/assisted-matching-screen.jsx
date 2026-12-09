"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Loader2, Sparkles, UserCheck, X } from "lucide-react";
import { toast } from "sonner";
import { LoadError } from "@/components/app/load-error";
import { UserAvatar } from "@/components/app/user-avatar";
import { EmptyState, ListSkeleton, PageHeading } from "@/components/matching/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useResource } from "@/hooks/use-resource";
import { errorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/roommate-display";
import { profileRoute, recommendationDetailRoute } from "@/lib/routes";
import {
  createAssistedMatchingRequest,
  getMyAssistedMatchingRequests,
  respondAssistedMatchingRequest,
} from "@/services/assisted-matching.service";

const STATUS_LABELS = {
  REQUESTED: "Request submitted",
  UNDER_REVIEW: "Under review",
  SUGGESTED: "Suggestions available",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  CLOSED: "Closed",
};

export function AssistedMatchingScreen() {
  const [city, setCity] = useState("Mumbai");
  const [localities, setLocalities] = useState("");
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [moveInDate, setMoveInDate] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const resource = useResource("my-assisted-requests", (signal) =>
    getMyAssistedMatchingRequests(1, 20, signal),
  );

  const requests = resource.data?.requests ?? [];

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const parsedLocalities = localities
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const created = await createAssistedMatchingRequest({
        preferredCity: city.trim() || null,
        preferredLocalities: parsedLocalities.length > 0 ? parsedLocalities : null,
        budgetMin: budgetMin ? Number(budgetMin) : null,
        budgetMax: budgetMax ? Number(budgetMax) : null,
        moveInDate: moveInDate || null,
        notes: notes.trim() || null,
      });
      resource.setData((prev) =>
        prev ? { ...prev, requests: [created, ...prev.requests] } : prev,
      );
      toast.success("Assisted matching request submitted");
      setNotes("");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRespond(requestId, decision) {
    setBusyId(requestId);
    try {
      const res = await respondAssistedMatchingRequest(requestId, decision);
      resource.setData((prev) =>
        prev
          ? {
              ...prev,
              requests: prev.requests.map((r) =>
                r.requestId === requestId ? res.request : r,
              ),
            }
          : prev,
      );
      if (res.requiresMutualLike) {
        toast.success(
          "Both of you accepted! Visit their profile to send a mutual Like and start chatting.",
        );
      } else {
        toast.success(decision === "ACCEPTED" ? "Suggestion accepted" : "Suggestion declined");
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="container-page max-w-5xl space-y-8 py-6 sm:py-8">
      <PageHeading
        eyebrow="Concierge matching"
        title="Assisted matching"
        subtitle="Need help finding the right flatmate? Share your requirements and our team will suggest compatible roommates for both of you to review."
      />

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-[#20243A]/10 bg-white p-6 shadow-sm space-y-4"
      >
        <h2 className="text-lg font-bold text-[#20243A]">Request matching assistance</h2>
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="am-city">Preferred city</Label>
            <Input
              id="am-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Mumbai"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="am-localities">Localities (comma separated)</Label>
            <Input
              id="am-localities"
              value={localities}
              onChange={(e) => setLocalities(e.target.value)}
              placeholder="Powai, Andheri West"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="am-movein">Move-in date</Label>
            <Input
              id="am-movein"
              type="date"
              value={moveInDate}
              onChange={(e) => setMoveInDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="am-bmin">Min budget (₹)</Label>
            <Input
              id="am-bmin"
              type="number"
              min={0}
              value={budgetMin}
              onChange={(e) => setBudgetMin(e.target.value)}
              placeholder="12000"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="am-bmax">Max budget (₹)</Label>
            <Input
              id="am-bmax"
              type="number"
              min={0}
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
              placeholder="18000"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="am-notes">Roommate requirements</Label>
          <Textarea
            id="am-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Share your work routine, preferred flat setup, or any specific expectations..."
          />
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={submitting}
            className="bg-[#FF7058] text-white hover:bg-[#e55e47]"
          >
            {submitting ? (
              <>
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              "Submit request"
            )}
          </Button>
        </div>
      </form>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[#20243A]">Your requests &amp; suggestions</h2>

        {resource.status === "loading" && <ListSkeleton count={3} />}
        {resource.status === "error" && (
          <LoadError
            title="Could not load assisted matching requests"
            message={errorMessage(resource.error)}
            onRetry={resource.reload}
          />
        )}
        {resource.status === "ready" && requests.length === 0 && (
          <EmptyState
            icon={UserCheck}
            title="No assisted matching requests yet"
            body="Submit the form above whenever you'd like our team to suggest compatible roommates."
          />
        )}

        {resource.status === "ready" && requests.length > 0 && (
          <div className="space-y-4">
            {requests.map((req) => {
              const busy = busyId === req.requestId;
              return (
                <div
                  key={req.requestId}
                  className="rounded-3xl border border-[#20243A]/10 bg-white p-5 shadow-sm space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-[#B9A7F5]/20 text-[#20243A]">
                        {STATUS_LABELS[req.status] ?? req.status}
                      </Badge>
                      {req.preferredCity && (
                        <span className="text-sm font-medium capitalize text-[#20243A]">
                          {req.preferredCity}
                          {req.preferredLocalities?.length
                            ? ` (${req.preferredLocalities.join(", ")})`
                            : ""}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[#73778A]">
                      {formatDateTime(req.createdAt)}
                    </span>
                  </div>

                  {req.notes && <p className="text-sm text-[#73778A]">{req.notes}</p>}

                  {req.suggestedUser && (
                    <div className="rounded-2xl bg-[#FFF9F4] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            name={req.suggestedUser.displayName}
                            src={req.suggestedUser.profileImage}
                            className="size-11"
                          />
                          <div>
                            <p className="text-xs font-semibold uppercase text-[#73778A]">
                              Suggested roommate
                            </p>
                            <p className="font-bold text-[#20243A]">
                              {req.suggestedUser.displayName}
                              {req.suggestedUser.age ? `, ${req.suggestedUser.age}` : ""}
                            </p>
                          </div>
                        </div>

                        {req.compatibility && (
                          <Badge className="bg-[#279B72] text-white">
                            <Sparkles className="mr-1 h-3 w-3" />
                            {req.compatibility.compatibilityScore}% Match
                          </Badge>
                        )}
                      </div>

                      {req.compatibility?.explanation && (
                        <p className="text-xs text-[#73778A]">{req.compatibility.explanation}</p>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <Button asChild size="sm" variant="outline">
                          <Link href={recommendationDetailRoute(req.suggestedUser.userId)}>
                            Compare compatibility
                          </Link>
                        </Button>
                        <Button asChild size="sm" variant="outline">
                          <Link href={profileRoute(req.suggestedUser.userId)}>
                            View profile
                          </Link>
                        </Button>
                        {req.status === "SUGGESTED" && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              disabled={busy}
                              onClick={() => handleRespond(req.requestId, "ACCEPTED")}
                              className="bg-[#279B72] text-white hover:bg-[#1f805e]"
                            >
                              <Check className="mr-1 h-3.5 w-3.5" />
                              Accept
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() => handleRespond(req.requestId, "DECLINED")}
                            >
                              <X className="mr-1 h-3.5 w-3.5" />
                              Decline
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
