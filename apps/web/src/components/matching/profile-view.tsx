"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bookmark, BookmarkCheck, Heart, HeartHandshake, RefreshCw, UserX, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { useProfileActions, type MatchEvent } from "@/hooks/use-profile-actions";
import { useResource } from "@/hooks/use-resource";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { matchRoute, ROUTES } from "@/lib/routes";
import type { DiscoveryAction, ProfileDetail } from "@/schemas/matching";
import { getMyLifestyle } from "@/services/lifestyle.service";
import { getDiscoveryProfile } from "@/services/discovery.service";
import { useDiscoveryStore } from "@/store/discovery-store";

import { CompatibilityPanel } from "./compatibility";
import { MatchModal } from "./match-modal";
import { IncompleteProfileNotice, useViewer } from "./matching-shell";
import { ProfileAbout, ProfileHero } from "./profile-details";
import { BlockDialog, ReportDialog } from "./safety-dialogs";
import { EmptyState, LinkButton } from "./states";

/** /discover/profile/[userId] — full profile, compatibility and actions. */
export function ProfileView({ userId }: { userId: string }) {
  const router = useRouter();
  const { viewer } = useViewer();
  const detail = useResource(userId, (signal) => getDiscoveryProfile(userId, signal));
  const myLifestyle = useResource("me", () => getMyLifestyle());
  const [matchEvent, setMatchEvent] = useState<MatchEvent | null>(null);
  const closeMatch = useCallback(() => setMatchEvent(null), []);
  const { act, toggleSave, block, pending, saved } = useProfileActions({ onMatch: setMatchEvent });

  // The server's answer is the source of truth for this profile's saved state.
  const loaded = detail.status === "ready" ? detail.data : null;
  useEffect(() => {
    if (loaded) useDiscoveryStore.getState().setSaved(loaded.profile.userId, loaded.isSaved);
  }, [loaded]);

  const back = () => (window.history.length > 1 ? router.back() : router.push(ROUTES.discover));

  if (detail.status === "loading") {
    return (
      <div role="status" aria-label="Loading profile" className="mx-auto max-w-3xl animate-pulse space-y-5 pt-6 lg:pt-0">
        <div className="h-10 w-32 rounded-full bg-sand" />
        <div className="h-80 rounded-[1.75rem] bg-white" />
        <div className="h-48 rounded-3xl bg-white" />
      </div>
    );
  }

  if (detail.status === "error") {
    const err = detail.error;
    if (err instanceof ApiError && err.code === "PROFILE_INCOMPLETE") return <IncompleteProfileNotice />;
    const notFound = err instanceof ApiError && (err.status === 404 || err.status === 422);
    return (
      <div className="mx-auto max-w-xl pt-6 lg:pt-0">
        <EmptyState
          icon={notFound ? UserX : RefreshCw}
          title={notFound ? "This profile is not available" : "We couldn't load this profile"}
          actions={
            notFound ? (
              <LinkButton href={ROUTES.discover} variant="default">
                Back to discover
              </LinkButton>
            ) : (
              <Button size="lg" onClick={detail.reload}>
                <RefreshCw data-icon="inline-start" aria-hidden="true" /> Try again
              </Button>
            )
          }
        >
          <p>{notFound ? "They may have paused their account, or you're no longer a match on location, budget or preferences." : errorMessage(err)}</p>
        </EmptyState>
      </div>
    );
  }

  const { profile, myAction, isSaved, matchId } = detail.data;
  const busy = pending[profile.userId] !== undefined;
  const savedNow = saved[profile.userId] ?? isSaved;
  const mineHobbies = myLifestyle.data?.hobbies ?? [];
  const theirs = new Set((profile.lifestyle?.hobbies ?? []).map((h) => h.toLowerCase()));
  const sharedHobbies = mineHobbies.filter((h) => theirs.has(h.toLowerCase()));

  const update = (patch: Partial<ProfileDetail>) => detail.setData((d) => ({ ...d, ...patch }));

  async function decide(action: DiscoveryAction) {
    const outcome = await act(profile, action);
    if (!outcome) return;
    if (outcome.ok) {
      update({ myAction: outcome.result.action, matchId: outcome.result.match?.matchId ?? null });
    } else if (outcome.gone) {
      detail.reload();
    }
  }

  async function save() {
    const next = await toggleSave(profile, savedNow);
    if (next !== null) update({ isSaved: next });
  }

  return (
    <div className="mx-auto max-w-5xl pt-5 lg:pt-0">
      <button type="button" onClick={back} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" /> Back
      </button>

      <div className="mt-2 grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-5">
          <ProfileHero profile={profile}>
            <StatusNote myAction={myAction} matchId={matchId} name={profile.displayName} />
            <div className="mt-5 flex flex-wrap gap-2.5">
              {matchId ? (
                <Button asChild size="lg" className="flex-1 sm:flex-none">
                  <Link href={matchRoute(matchId)}>
                    <HeartHandshake data-icon="inline-start" aria-hidden="true" /> View match
                  </Link>
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    className="flex-1 bg-white sm:flex-none"
                    disabled={busy || myAction === "PASS"}
                    onClick={() => void decide("PASS")}
                    aria-label={`Pass on ${profile.displayName}`}
                  >
                    <X data-icon="inline-start" aria-hidden="true" /> {pending[profile.userId] === "PASS" ? "Passing…" : myAction === "PASS" ? "Passed" : "Pass"}
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    className="flex-1 sm:flex-none"
                    disabled={busy || myAction === "LIKE"}
                    onClick={() => void decide("LIKE")}
                    aria-label={`Like ${profile.displayName}`}
                  >
                    <Heart data-icon="inline-start" className="fill-current" aria-hidden="true" />
                    {pending[profile.userId] === "LIKE" ? "Liking…" : myAction === "LIKE" ? "Liked" : "Like"}
                  </Button>
                </>
              )}
              <Button
                type="button"
                size="lg"
                variant="outline"
                className="flex-1 bg-white sm:flex-none"
                disabled={busy}
                aria-pressed={savedNow}
                onClick={() => void save()}
              >
                {savedNow ? <BookmarkCheck data-icon="inline-start" className="fill-current" aria-hidden="true" /> : <Bookmark data-icon="inline-start" aria-hidden="true" />}
                {savedNow ? "Saved" : "Save"}
              </Button>
            </div>
          </ProfileHero>

          {profile.compatibility ? <CompatibilityPanel compatibility={profile.compatibility} title={`You & ${profile.displayName}`} className="lg:hidden" /> : null}

          <ProfileAbout profile={profile} sharedHobbies={sharedHobbies} />

          <div className="flex flex-wrap justify-center gap-2 border-t border-border pt-4">
            <ReportDialog userId={profile.userId} name={profile.displayName} triggerClassName="text-ink-soft" />
            <BlockDialog
              name={profile.displayName}
              pending={pending[profile.userId] === "BLOCK"}
              triggerClassName="text-ink-soft"
              onConfirm={async () => {
                const ok = await block(profile);
                if (ok) router.replace(ROUTES.discover);
                return ok;
              }}
            />
          </div>
        </div>

        <aside className="hidden lg:block" aria-label="Compatibility details">
          <div className="sticky top-24">{profile.compatibility ? <CompatibilityPanel compatibility={profile.compatibility} title={`You & ${profile.displayName}`} /> : null}</div>
        </aside>
      </div>

      <MatchModal event={matchEvent} viewer={{ name: viewer.fullName, photo: viewer.profileImage }} onClose={closeMatch} />
    </div>
  );
}

function StatusNote({ myAction, matchId, name }: { myAction: DiscoveryAction | null; matchId: string | null; name: string }) {
  if (matchId) {
    return <p className="mt-4 rounded-2xl bg-green-tint px-3.5 py-2.5 text-sm font-medium text-green-ink">You and {name} are matched.</p>;
  }
  if (myAction === "LIKE") {
    return (
      <p className="mt-4 rounded-2xl bg-coral-tint px-3.5 py-2.5 text-sm text-ink" aria-live="polite">
        You liked {name} — if they like you back, it&apos;s a match.
      </p>
    );
  }
  if (myAction === "PASS") {
    return (
      <p className="mt-4 rounded-2xl bg-sand px-3.5 py-2.5 text-sm text-ink" aria-live="polite">
        You passed on {name} — changed your mind? You can still like them.
      </p>
    );
  }
  return null;
}
