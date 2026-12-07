"use client";

import { HeartHandshake, Loader2, MessageCircle, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { SegmentedControl } from "@/components/forms/segmented-control";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePagedList } from "@/hooks/use-paged-list";
import { errorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/roommate-display";
import { chatRoute, matchRoute, ROUTES } from "@/lib/routes";
import type { MatchListItem } from "@/schemas/matching";
import { getMatches, type MatchStatusFilter } from "@/services/matches.service";

import { PersonCard } from "./person-row";
import { EmptyState, LinkButton, ListSkeleton, PageHeading } from "./states";

const PAGE_SIZE = 12;

export function MatchesScreen() {
  const [status, setStatus] = useState<MatchStatusFilter>("active");
  return (
    <div>
      <PageHeading
        title="Your matches"
        description="People who liked you back. Start a conversation to discuss flatshare expectations."
        actions={
          <div className="w-64">
            <SegmentedControl
              name="match-status"
              ariaLabel="Which matches to show"
              value={status}
              onChange={setStatus}
              options={[
                { value: "active", label: "Active" },
                { value: "all", label: "Include ended" },
              ]}
            />
          </div>
        }
      />
      <MatchesList key={status} status={status} />
    </div>
  );
}

function MatchesList({ status }: { status: MatchStatusFilter }) {
  const list = usePagedList<MatchListItem>(
    async (page, signal) => {
      const res = await getMatches(page, PAGE_SIZE, status, signal);
      return { items: res.matches, pagination: res.pagination };
    },
    (m) => m.matchId,
  );

  if (list.status === "loading") return <ListSkeleton label="Loading matches" />;
  if (list.status === "error" && list.items.length === 0) {
    return (
      <EmptyState
        icon={RefreshCw}
        title="We couldn't load your matches"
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
        icon={HeartHandshake}
        title="No matches yet"
        actions={<LinkButton href={ROUTES.discover} variant="default">Discover flatmates</LinkButton>}
      >
        <p>When someone you liked likes you back, they&apos;ll appear here. Keep discovering — good flatmates are worth the wait.</p>
      </EmptyState>
    );
  }

  return (
    <>
      <p className="mb-3 text-sm text-ink-soft" aria-live="polite">
        {list.pagination?.total ?? list.items.length} {status === "active" ? "active" : ""} {(list.pagination?.total ?? 0) === 1 ? "match" : "matches"}
      </p>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.items.map((m) => (
          <PersonCard
            key={m.matchId}
            profile={m.user}
            href={matchRoute(m.matchId)}
            score={m.compatibilityScoreAtMatch}
            scoreLabel="compatible when you matched"
            muted={m.status !== "active"}
            badge={m.status !== "active" ? <Badge variant="sand" className="mb-1">{m.endedByMe ? "You unmatched" : "Match ended"}</Badge> : null}
            meta={<>Matched {formatDateTime(m.matchedAt)}</>}
          >
            <div className={m.status === "active" && m.conversationId ? "grid grid-cols-2 gap-2" : "flex"}>
              {m.status === "active" && m.conversationId ? (
                <LinkButton href={chatRoute(m.conversationId)} variant="default">
                  <MessageCircle data-icon="inline-start" aria-hidden="true" /> Message
                </LinkButton>
              ) : null}
              <LinkButton href={matchRoute(m.matchId)}>
                View match
              </LinkButton>
            </div>
          </PersonCard>
        ))}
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
            {list.loadingMore ? "Loading…" : "Load more matches"}
          </Button>
        </div>
      ) : null}
    </>
  );
}
