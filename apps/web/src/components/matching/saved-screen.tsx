"use client";

import { Bookmark, Heart, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePagedList } from "@/hooks/use-paged-list";
import { useProfileActions, type MatchEvent } from "@/hooks/use-profile-actions";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { budgetLine, formatDateTime } from "@/lib/roommate-display";
import { profileRoute, ROUTES } from "@/lib/routes";
import type { SavedItem } from "@/schemas/matching";
import { getSavedProfiles } from "@/services/saved-profiles.service";

import { MatchModal } from "./match-modal";
import { useViewer } from "./matching-shell";
import { PersonCard } from "./person-row";
import { EmptyState, LinkButton, ListSkeleton, PageHeading } from "./states";

const PAGE_SIZE = 12;

export function SavedScreen() {
  const { viewer } = useViewer();
  const list = usePagedList<SavedItem>(
    async (page, signal) => {
      const res = await getSavedProfiles(page, PAGE_SIZE, signal);
      return { items: res.profiles, pagination: res.pagination };
    },
    (s) => s.user.userId,
  );
  const [matchEvent, setMatchEvent] = useState<MatchEvent | null>(null);
  const closeMatch = useCallback(() => setMatchEvent(null), []);
  const { act, toggleSave, pending } = useProfileActions({ onMatch: setMatchEvent });
  /** userId → "liked" | "matched", confirmed by the server in this visit. */
  const [liked, setLiked] = useState<Record<string, "liked" | "matched">>({});

  async function like(item: SavedItem) {
    const outcome = await act(item.user, "LIKE");
    if (!outcome) return;
    if (outcome.ok) setLiked((l) => ({ ...l, [item.user.userId]: outcome.result.isMatch ? "matched" : "liked" }));
    else if (outcome.error instanceof ApiError && outcome.error.code === "ALREADY_MATCHED") setLiked((l) => ({ ...l, [item.user.userId]: "matched" }));
    else if (outcome.gone) list.removeItem(item.user.userId);
  }

  async function remove(item: SavedItem) {
    const result = await toggleSave(item.user, true);
    if (result === false) list.removeItem(item.user.userId);
  }

  const content = (() => {
    if (list.status === "loading") return <ListSkeleton label="Loading saved profiles" />;
    if (list.status === "error" && list.items.length === 0) {
      return (
        <EmptyState
          icon={RefreshCw}
          title="We couldn't load your saved profiles"
          actions={
            <Button size="lg" onClick={list.reload}>
              <RefreshCw data-icon="inline-start" aria-hidden="true" /> Try again
            </Button>
          }
        >
          <p role="alert">{errorMessage(list.error)}</p>
        </EmptyState>
      );
    }
    if (list.items.length === 0) {
      return (
        <EmptyState
          icon={Bookmark}
          title="Nothing saved yet"
          actions={<LinkButton href={ROUTES.discover} variant="default">Discover flatmates</LinkButton>}
        >
          <p>Tap Save on any profile to come back to it later. Saving is private — they aren&apos;t told.</p>
        </EmptyState>
      );
    }
    return (
      <>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.items.map((item) => {
            const u = item.user;
            const state = liked[u.userId];
            const busy = pending[u.userId] !== undefined;
            return (
              <PersonCard
                key={u.userId}
                profile={u}
                href={profileRoute(u.userId)}
                score={u.compatibility?.compatibilityScore}
                badge={state ? <Badge variant={state === "matched" ? "success" : "coral"} className="mb-1">{state === "matched" ? "Matched" : "Liked"}</Badge> : null}
                meta={
                  <>
                    {budgetLine(u)} · Saved {formatDateTime(item.savedAt)}
                  </>
                }
              >
                <LinkButton href={profileRoute(u.userId)}>View profile</LinkButton>
                <Button size="lg" onClick={() => void like(item)} disabled={busy || state !== undefined} aria-label={`Like ${u.displayName}`}>
                  {pending[u.userId] === "LIKE" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Heart className="fill-current" aria-hidden="true" />}
                  {state ? "Liked" : "Like"}
                </Button>
                <Button size="lg" variant="ghost" onClick={() => void remove(item)} disabled={busy} aria-label={`Remove ${u.displayName} from saved`}>
                  <Trash2 aria-hidden="true" /> Remove
                </Button>
              </PersonCard>
            );
          })}
        </ul>
        {list.hasMore ? (
          <div className="mt-6 text-center">
            <Button
              size="lg"
              variant="outline"
              className="bg-white"
              disabled={list.loadingMore}
              onClick={() => list.loadMore().catch((e: unknown) => toast.error(errorMessage(e)))}
            >
              {list.loadingMore ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {list.loadingMore ? "Loading…" : "Load more"}
            </Button>
          </div>
        ) : null}
      </>
    );
  })();

  return (
    <div>
      <PageHeading
        title="Saved profiles"
        description={
          list.pagination && list.items.length ? `${list.pagination.total} saved · only you can see this list` : "Only you can see this list."
        }
      />
      {content}
      <MatchModal event={matchEvent} viewer={{ name: viewer.fullName, photo: viewer.profileImage }} onClose={closeMatch} />
    </div>
  );
}
