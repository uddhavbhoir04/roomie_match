"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, HeartCrack, MessageCircle, RefreshCw, UserX } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useProfileActions } from "@/hooks/use-profile-actions";
import { useResource } from "@/hooks/use-resource";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/roommate-display";
import { chatRoute, ROUTES } from "@/lib/routes";
import { getMatch, unmatch } from "@/services/matches.service";

import { CompatibilityPanel } from "./compatibility";
import { ProfileAbout, ProfileHero } from "./profile-details";
import { BlockDialog, ReportDialog } from "./safety-dialogs";
import { EmptyState, LinkButton } from "./states";

/** /matches/[matchId] — match details. Chat is Phase 4 and is shown as coming soon, never faked. */
export function MatchDetailScreen({ matchId }: { matchId: string }) {
  const router = useRouter();
  const match = useResource(matchId, (signal) => getMatch(matchId, signal));
  const { block, pending } = useProfileActions();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [unmatching, setUnmatching] = useState(false);

  if (match.status === "loading") {
    return (
      <div role="status" aria-label="Loading match" className="mx-auto max-w-5xl animate-pulse space-y-5 pt-6 lg:pt-0">
        <div className="h-10 w-32 rounded-full bg-sand" />
        <div className="h-80 rounded-[1.75rem] bg-white" />
      </div>
    );
  }

  if (match.status === "error") {
    const notFound = match.error instanceof ApiError && (match.error.status === 404 || match.error.status === 422);
    return (
      <div className="mx-auto max-w-xl pt-6 lg:pt-0">
        <EmptyState
          icon={notFound ? UserX : RefreshCw}
          title={notFound ? "Match not found" : "We couldn't load this match"}
          actions={
            notFound ? (
              <LinkButton href={ROUTES.matches} variant="default">
                Back to matches
              </LinkButton>
            ) : (
              <Button size="lg" onClick={match.reload}>
                <RefreshCw data-icon="inline-start" aria-hidden="true" /> Try again
              </Button>
            )
          }
        >
          <p>{notFound ? "This match may have ended, or isn't one of yours." : errorMessage(match.error)}</p>
        </EmptyState>
      </div>
    );
  }

  const m = match.data;
  const active = m.status === "active";
  const name = m.user.displayName;

  async function confirmUnmatch() {
    setUnmatching(true);
    try {
      const summary = await unmatch(m.matchId);
      match.setData((d) => ({ ...d, ...summary }));
      setConfirmOpen(false);
      toast.success(`You unmatched ${name}`);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setUnmatching(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl pt-5 lg:pt-0">
      <Link href={ROUTES.matches} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" /> All matches
      </Link>

      <div className="mt-2 grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-5">
          <ProfileHero profile={m.user}>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              {active ? <Badge variant="success">Matched</Badge> : <Badge variant="sand">{m.endedByMe ? "You unmatched" : "Match ended"}</Badge>}
              <span className="text-ink-soft">
                Matched {formatDateTime(m.matchedAt)} · {m.compatibilityScoreAtMatch}% compatible at the time
              </span>
            </div>
          </ProfileHero>

          <section aria-labelledby="chat-title" className="rounded-3xl bg-ink p-5 text-white sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-lavender">
                <MessageCircle className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="chat-title" className="flex flex-wrap items-center gap-2 text-lg font-bold">
                  Conversation
                </h2>
                <p className="mt-1 text-sm text-white/75">
                  {active
                    ? `Message ${name} directly in RoomieMatch to discuss move-in dates, budget split, and house rules.`
                    : "This match has ended, so new messages cannot be sent."}
                </p>
              </div>
            </div>
            {m.conversationId ? (
              <Button asChild size="lg" className="mt-4 w-full sm:w-auto">
                <Link href={chatRoute(m.conversationId)}>
                  <MessageCircle data-icon="inline-start" aria-hidden="true" />{" "}
                  {active ? "Open conversation" : "View conversation history"}
                </Link>
              </Button>
            ) : (
              <Button size="lg" className="mt-4 w-full sm:w-auto" disabled>
                <MessageCircle data-icon="inline-start" aria-hidden="true" /> Conversation unavailable
              </Button>
            )}
          </section>

          <CompatibilityPanel compatibility={m.compatibility} title="Compatibility today" className="lg:hidden" />
          <ProfileAbout profile={m.user} />

          <div className="flex flex-wrap justify-center gap-2 border-t border-border pt-4">
            {active ? (
              <Button type="button" variant="ghost" size="lg" className="text-ink-soft" onClick={() => setConfirmOpen(true)}>
                <HeartCrack data-icon="inline-start" aria-hidden="true" /> Unmatch
              </Button>
            ) : null}
            <ReportDialog userId={m.user.userId} name={name} triggerClassName="text-ink-soft" />
            <BlockDialog
              name={name}
              pending={pending[m.user.userId] === "BLOCK"}
              triggerClassName="text-ink-soft"
              onConfirm={async () => {
                const ok = await block(m.user);
                if (ok) router.replace(ROUTES.matches);
                return ok;
              }}
            />
          </div>
        </div>

        <aside className="hidden lg:block" aria-label="Compatibility details">
          <div className="sticky top-24">
            <CompatibilityPanel compatibility={m.compatibility} title="Compatibility today" />
          </div>
        </aside>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="rounded-3xl p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-ink">Unmatch {name}?</DialogTitle>
            <DialogDescription className="text-sm text-ink-soft">
              The match ends for both of you and can&apos;t be restored. You won&apos;t appear in each other&apos;s discovery again.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 gap-2 sm:gap-2">
            <Button type="button" variant="outline" size="lg" onClick={() => setConfirmOpen(false)}>
              Keep match
            </Button>
            <Button type="button" variant="dark" size="lg" disabled={unmatching} onClick={() => void confirmUnmatch()}>
              {unmatching ? "Unmatching…" : "Unmatch"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
