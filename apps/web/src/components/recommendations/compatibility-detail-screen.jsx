"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  Wallet,
} from "lucide-react";
import { LoadError } from "@/components/app/load-error";
import { UserAvatar } from "@/components/app/user-avatar";
import { ListSkeleton } from "@/components/matching/states";
import { CompatibilityRing } from "@/components/roommate/compatibility-ring";
import { VerifiedBadge } from "@/components/roommate/verified-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useResource } from "@/hooks/use-resource";
import { errorMessage } from "@/lib/api/errors";
import { budgetText, formatDate } from "@/lib/summaries";
import { ROUTES, profileRoute } from "@/lib/routes";
import { ADVANCED_CATEGORY_KEYS } from "@/schemas/recommendations";
import { getCompatibilityDetails } from "@/services/recommendations.service";

const CATEGORY_LABELS = {
  sleep: "Sleep schedule",
  cleaning: "Cleaning habits",
  budget: "Budget",
  location: "Location",
  smokingDrinking: "Smoking & drinking",
  guestsParties: "Guests & parties",
  workRoutine: "Work routine",
  moveIn: "Move-in date",
  food: "Food preferences",
  pets: "Pets",
  privacy: "Privacy",
  hobbies: "Hobbies & interests",
};

export function CompatibilityDetailScreen({ userId }) {
  const resource = useResource(
    userId ? `compat-${userId}` : null,
    (signal) => getCompatibilityDetails(userId, signal),
  );

  if (resource.status === "loading") {
    return (
      <div className="container-page max-w-4xl py-8">
        <ListSkeleton count={3} />
      </div>
    );
  }

  if (resource.status === "error") {
    return (
      <div className="container-page max-w-4xl py-8">
        <LoadError
          title="Could not load compatibility details"
          message={errorMessage(resource.error)}
          onRetry={resource.reload}
        />
      </div>
    );
  }

  const data = resource.data;
  if (!data) return null;

  const { profile: p } = data;

  return (
    <div className="container-page max-w-4xl space-y-6 py-6 sm:py-8">
      <Link
        href={ROUTES.recommendations}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#73778A] hover:text-[#20243A]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to recommendations
      </Link>

      {/* Non-negotiable hard conflict banner */}
      {(!data.isEligible || data.hardConflicts.length > 0) && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold">Not eligible due to non-negotiable preference conflicts</p>
            <p>
              This profile conflicts with one or more non-negotiable requirements (
              {data.hardConflicts.join(", ")}). RoomieMatch does not recommend incompatible matches
              regardless of category scores.
            </p>
          </div>
        </div>
      )}

      {/* Summary card */}
      <section className="rounded-3xl border border-[#20243A]/10 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <UserAvatar name={p.displayName} src={p.profileImage} className="size-16 text-lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-[#20243A]">
                  {p.displayName}
                  {p.age ? `, ${p.age}` : ""}
                </h1>
                {p.isIdentityVerified === true ? <VerifiedBadge /> : null}
                <Badge
                  className={
                    data.isEligible
                      ? "bg-[#279B72]/15 text-[#279B72]"
                      : "bg-red-100 text-red-700"
                  }
                >
                  {data.isEligible ? "Eligible match" : "Ineligible"}
                </Badge>
              </div>
              <p className="mt-1 text-sm text-[#73778A]">
                {p.occupation || "Roommate seeker"} · {p.city || "City unset"}
              </p>
            </div>
          </div>

          <CompatibilityRing value={data.compatibilityScore} size={84} label="compatibility" />
        </div>

        <p className="mt-4 rounded-2xl bg-[#FFF9F4] p-4 text-sm text-[#20243A]">
          {data.explanation}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={profileRoute(p.userId)}>View full profile</Link>
          </Button>
        </div>
      </section>

      {/* Location, Budget, Move-in breakdown */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#20243A]/10 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-[#73778A]">
            <MapPin className="h-4 w-4 text-[#FF7058]" />
            Location
          </div>
          <p className="mt-2 text-lg font-bold text-[#20243A]">
            {data.locationCompatibility.score !== null
              ? `${data.locationCompatibility.score}%`
              : "Unknown"}
          </p>
          <p className="mt-1 text-xs text-[#73778A]">
            Status: {data.locationCompatibility.status}
            {data.locationCompatibility.distanceKm !== null
              ? ` · ${data.locationCompatibility.distanceKm} km apart`
              : ""}
          </p>
        </div>

        <div className="rounded-2xl border border-[#20243A]/10 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-[#73778A]">
            <Wallet className="h-4 w-4 text-[#FF7058]" />
            Budget overlap
          </div>
          <p className="mt-2 text-lg font-bold text-[#20243A]">
            {data.budgetCompatibility.score !== null
              ? `${data.budgetCompatibility.score}%`
              : "Unknown"}
          </p>
          <p className="mt-1 text-xs text-[#73778A]">
            {data.budgetCompatibility.overlapMin !== null
              ? `Overlap: ${budgetText(
                  data.budgetCompatibility.overlapMin,
                  data.budgetCompatibility.overlapMax,
                )}`
              : "No overlapping range"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#20243A]/10 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-[#73778A]">
            <Calendar className="h-4 w-4 text-[#FF7058]" />
            Move-in date
          </div>
          <p className="mt-2 text-lg font-bold text-[#20243A]">
            {data.moveInCompatibility.score !== null
              ? `${data.moveInCompatibility.score}%`
              : "Unknown"}
          </p>
          <p className="mt-1 text-xs text-[#73778A]">
            {data.moveInCompatibility.daysApart !== null
              ? `${data.moveInCompatibility.daysApart} days apart (${data.moveInCompatibility.status})`
              : p.moveInDate
                ? `Target: ${formatDate(p.moveInDate)}`
                : "Move-in date missing"}
          </p>
        </div>
      </section>

      {/* 12-Category visual breakdown */}
      <section className="rounded-3xl border border-[#20243A]/10 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-[#20243A]">Category breakdown</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {ADVANCED_CATEGORY_KEYS.map((key) => {
            const val = data.breakdown[key];
            return (
              <div key={key} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-[#20243A]">{CATEGORY_LABELS[key]}</span>
                  <span className="text-xs font-semibold text-[#73778A]">
                    {val !== null ? `${val}%` : "Unknown"}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#F5F0EA]">
                  <div
                    className={`h-full rounded-full ${
                      val === null
                        ? "bg-[#73778A]/30"
                        : val >= 80
                          ? "bg-[#279B72]"
                          : val >= 55
                            ? "bg-[#B9A7F5]"
                            : "bg-[#FF7058]"
                    }`}
                    style={{ width: `${val ?? 50}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Strengths & Potential conflicts */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-[#20243A]/10 bg-white p-5 space-y-3">
          <h2 className="text-base font-bold text-[#20243A]">Compatibility strengths</h2>
          {data.strengths.length === 0 ? (
            <p className="text-sm text-[#73778A]">No standout category strengths recorded yet.</p>
          ) : (
            <ul className="space-y-2">
              {data.strengths.map((s) => (
                <li key={s} className="flex items-center gap-2 text-sm text-[#279B72]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {s}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-3xl border border-[#20243A]/10 bg-white p-5 space-y-3">
          <h2 className="text-base font-bold text-[#20243A]">Potential differences</h2>
          {data.potentialConflicts.length === 0 ? (
            <p className="text-sm text-[#73778A]">No significant lifestyle conflicts detected.</p>
          ) : (
            <ul className="space-y-2">
              {data.potentialConflicts.map((c) => (
                <li key={c} className="flex items-start gap-2 text-sm text-[#73778A]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF7058]" />
                  {c}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
