"use client";

import Link from "next/link";
import { AnimatePresence } from "motion/react";
import {
  Bookmark,
  BookmarkCheck,
  Heart,
  HeartHandshake,
  Info,
  MapPin,
  RefreshCw,
  RotateCcw,
  SearchX,
  SlidersHorizontal,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useProfileActions, type MatchEvent } from "@/hooks/use-profile-actions";
import { activeFilterCount } from "@/lib/discovery-filters";
import { profileRoute, ROUTES } from "@/lib/routes";
import { budgetText, cityLabel, localityLabels } from "@/lib/summaries";
import { cn } from "@/lib/utils";
import type { DiscoveryAction } from "@/schemas/matching";
import { useDiscoveryStore } from "@/store/discovery-store";

import { CompatibilityPanel } from "./compatibility";
import { DiscoveryCard } from "./discovery-card";
import { MatchModal } from "./match-modal";
import { IncompleteProfileNotice, useViewer } from "./matching-shell";
import { DeckSkeleton, EmptyState, LinkButton } from "./states";
import { SwipeCard } from "./swipe-card";

const HELP_ID = "swipe-help";

export function DiscoverScreen() {
  const { viewer } = useViewer();
  const filters = useDiscoveryStore((s) => s.filters);
  const deck = useDiscoveryStore((s) => s.deck);
  const lastPassed = useDiscoveryStore((s) => s.lastPassed);
  const saved = useDiscoveryStore((s) => s.saved);
  const loadDeck = useDiscoveryStore((s) => s.loadDeck);
  const resetFilters = useDiscoveryStore((s) => s.resetFilters);
  const rewindPass = useDiscoveryStore((s) => s.rewindPass);
  /** Decided on anyone this session? Then an empty deck means "seen everyone", not "nobody fits". */
  const actedThisSession = useDiscoveryStore((s) => s.everActed);

  const [matchEvent, setMatchEvent] = useState<MatchEvent | null>(null);
  const closeMatch = useCallback(() => setMatchEvent(null), []);
  const { act, toggleSave, pending } = useProfileActions({ onMatch: setMatchEvent });
  /** +1 → the card leaves to the right (LIKE), -1 → to the left (PASS). */
  const [exitDir, setExitDir] = useState(1);

  const contextKey = viewer.updatedAt ?? "";
  useEffect(() => {
    void loadDeck({ contextKey });
  }, [filters, contextKey, loadDeck]);

  const top = deck.profiles[0];
  const next = deck.profiles[1];
  const topPending = top ? pending[top.userId] : undefined;
  const busy = topPending !== undefined;
  const topSaved = top ? saved[top.userId] === true : false;
  const filterCount = activeFilterCount(filters);
  const remaining = deck.status === "ready" ? Math.max(deck.profiles.length, deck.total - deck.actedSinceFetch) : null;

  const decide = useCallback(
    async (action: DiscoveryAction) => {
      if (!top) return false;
      setExitDir(action === "LIKE" ? 1 : -1);
      const outcome = await act(top, action);
      return outcome?.ok === true;
    },
    [top, act],
  );

  const save = useCallback(() => {
    if (top) void toggleSave(top, topSaved);
  }, [top, topSaved, toggleSave]);

  // Keyboard: ← pass, → like, S save. Ignored while typing, with modifiers, or while a dialog is open.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable=true], [role=dialog], [role=menu], [role=listbox]")) return;
      if (matchEvent || document.querySelector("[role=dialog]")) return;
      if (!top || busy) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        void decide("LIKE");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        void decide("PASS");
      } else if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        save();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [top, busy, decide, save, matchEvent]);

  useEffect(() => {
    if (deck.status === "ready") void useDiscoveryStore.getState().refillIfLow();
  }, [deck.status, deck.profiles.length]);

  const localities = localityLabels(viewer.city, viewer.preferredLocalities);

  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8">
      <div className="mx-auto w-full max-w-xl xl:max-w-none">
        <header className="pt-5 lg:pt-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">Find your compatible flatmate.</h1>
              <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-medium text-ink">
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white px-2.5 py-1 ring-1 ring-ink/8">
                  <MapPin className="size-3.5 shrink-0 text-coral-ink" aria-hidden="true" />
                  <span className="truncate">
                    {cityLabel(viewer.city)}
                    {localities.length ? ` · ${localities.slice(0, 2).join(", ")}${localities.length > 2 ? ` +${localities.length - 2}` : ""}` : ""}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 ring-1 ring-ink/8">
                  <Wallet className="size-3.5 text-coral-ink" aria-hidden="true" />
                  {budgetText(viewer.budgetMin, viewer.budgetMax)}
                </span>
              </div>
            </div>
            <Button asChild variant="outline" size="lg" className="relative shrink-0 bg-white">
              <Link href={ROUTES.discoverFilters} aria-label={filterCount ? `Filters, ${filterCount} active` : "Filters"}>
                <SlidersHorizontal data-icon="inline-start" aria-hidden="true" />
                <span className="hidden sm:inline">Filters</span>
                {filterCount ? (
                  <Badge className="ml-0.5 h-5 min-w-5 justify-center px-1.5 tabular-nums" aria-hidden="true">
                    {filterCount}
                  </Badge>
                ) : null}
              </Link>
            </Button>
          </div>
          <div className="mt-3 flex min-h-8 items-center justify-between gap-3 text-sm text-ink-soft">
            <p aria-live="polite">
              {remaining !== null && remaining > 0 ? (
                <>
                  <span className="font-semibold text-ink">{remaining}</span> compatible {remaining === 1 ? "flatmate" : "flatmates"} to review
                </>
              ) : null}
            </p>
            {deck.status === "ready" ? (
              <Button variant="ghost" size="sm" onClick={() => void loadDeck({ force: true, contextKey })} aria-label="Refresh profiles">
                <RefreshCw aria-hidden="true" /> Refresh
              </Button>
            ) : null}
          </div>
        </header>

        <div className="mt-3">
          {deck.status === "idle" || deck.status === "loading" ? (
            <DeckSkeleton />
          ) : deck.status === "incomplete" ? (
            <IncompleteProfileNotice />
          ) : deck.status === "error" ? (
            <EmptyState
              icon={RefreshCw}
              title="We couldn't load profiles"
              actions={
                <Button size="lg" onClick={() => void loadDeck({ force: true, contextKey })}>
                  <RefreshCw data-icon="inline-start" aria-hidden="true" /> Try again
                </Button>
              }
            >
              <p role="alert">{deck.error}</p>
            </EmptyState>
          ) : top ? (
            <>
              <p id={HELP_ID} className="sr-only">
                Swipe right or press the right arrow key to like. Swipe left or press the left arrow key to pass. Press S to save. You can also use the buttons below the card.
              </p>
              <div className="grid">
                {next ? (
                  <div className="pointer-events-none [grid-area:1/1] translate-y-3 scale-[0.96] opacity-60" aria-hidden="true" inert>
                    <DiscoveryCard profile={next} />
                  </div>
                ) : null}
                <div className="[grid-area:1/1]">
                  <AnimatePresence custom={exitDir} initial={false}>
                    <SwipeCard
                      key={top.userId}
                      profile={top}
                      pendingAction={topPending === "LIKE" || topPending === "PASS" ? topPending : null}
                      disabled={busy}
                      onDecide={decide}
                      describedBy={HELP_ID}
                    />
                  </AnimatePresence>
                </div>
              </div>

              <ActionBar
                busy={busy}
                pendingKind={topPending}
                saved={topSaved}
                name={top.displayName}
                profileHref={profileRoute(top.userId)}
                onPass={() => void decide("PASS")}
                onLike={() => void decide("LIKE")}
                onSave={save}
              />

              {top.compatibility ? (
                <CompatibilityPanel compatibility={top.compatibility} title={`You & ${top.displayName}`} className="mt-6 xl:hidden" />
              ) : null}
            </>
          ) : deck.initialTotal === 0 && filterCount > 0 ? (
            <EmptyState
              icon={SearchX}
              title="No flatmates match these filters"
              actions={
                <>
                  <Button size="lg" onClick={resetFilters}>
                    Reset filters
                  </Button>
                  <LinkButton href={ROUTES.discoverFilters}>Edit filters</LinkButton>
                </>
              }
            >
              <p>Try removing a filter or widening your budget range.</p>
            </EmptyState>
          ) : deck.initialTotal === 0 && !actedThisSession ? (
            <EmptyState
              icon={Users}
              title="We couldn't find compatible flatmates right now."
              actions={
                <>
                  <LinkButton href={`${ROUTES.editProfile}#location`}>Expand budget</LinkButton>
                  <LinkButton href={`${ROUTES.editProfile}#location`}>Change location</LinkButton>
                  <LinkButton href={`${ROUTES.editLifestyle}#preferences`}>Relax flexible preferences</LinkButton>
                </>
              }
            >
              <p>
                New people join every day. You could widen your budget, add more neighbourhoods, or loosen preferences you marked as flexible.
              </p>
              <p className="mt-2">Your non-negotiables stay exactly as you set them — only you can change those.</p>
            </EmptyState>
          ) : (
            <EmptyState
              icon={HeartHandshake}
              title="You've seen everyone for now"
              actions={
                <>
                  <LinkButton href={ROUTES.matches} variant="dark">
                    View my matches
                  </LinkButton>
                  <LinkButton href={ROUTES.saved}>Saved profiles</LinkButton>
                  <Button variant="ghost" size="lg" onClick={() => void loadDeck({ force: true, contextKey })}>
                    <RefreshCw data-icon="inline-start" aria-hidden="true" /> Check again
                  </Button>
                </>
              }
            >
              <p>You&apos;ve reviewed every compatible profile{filterCount ? " for these filters" : ""}. We&apos;ll have more as new flatmates join.</p>
            </EmptyState>
          )}
          {/* Also offered after the last card, so "You've seen everyone" never strands a mistaken pass. */}
          {deck.status === "ready" && lastPassed ? (
            <div className={cn("text-center", top ? "mt-2" : "mt-4")}>
              <Button variant="ghost" size="sm" onClick={() => rewindPass()} disabled={busy}>
                <RotateCcw aria-hidden="true" /> Undo pass on {lastPassed.displayName}
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      <aside className="hidden xl:block" aria-label="Compatibility details">
        <div className="sticky top-24 space-y-4">
          {deck.status === "ready" && top?.compatibility ? (
            <CompatibilityPanel compatibility={top.compatibility} title={`You & ${top.displayName}`} />
          ) : (
            <div className="rounded-3xl bg-white p-5 text-sm text-ink-soft shadow-soft ring-1 ring-ink/5">
              <h2 className="font-bold text-ink">How matching works</h2>
              <p className="mt-2">
                Scores compare sleep, cleaning, budget, habits, guests, work routine, food, pets and hobbies — both ways. People who break
                your non-negotiables never appear.
              </p>
            </div>
          )}
          <div className="rounded-3xl bg-ink p-5 text-sm text-white/80">
            <h2 className="font-bold text-white">Shortcuts</h2>
            <ul className="mt-2 space-y-1">
              <li>
                <Kbd>→</Kbd> Like · <Kbd>←</Kbd> Pass · <Kbd>S</Kbd> Save
              </li>
            </ul>
            <p className="mt-3 text-xs text-white/60">RoomieMatch is for finding flatmates — not dates.</p>
          </div>
        </div>
      </aside>

      <MatchModal event={matchEvent} viewer={{ name: viewer.fullName, photo: viewer.profileImage }} onClose={closeMatch} />
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-xs text-white">{children}</kbd>;
}

function ActionBar({
  busy,
  pendingKind,
  saved,
  name,
  profileHref,
  onPass,
  onLike,
  onSave,
}: {
  busy: boolean;
  pendingKind: string | undefined;
  saved: boolean;
  name: string;
  profileHref: string;
  onPass: () => void;
  onLike: () => void;
  onSave: () => void;
}) {
  return (
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 mt-4 bg-gradient-to-t from-cream via-cream/95 to-cream/0 px-4 pt-3 pb-3 lg:static lg:mx-0 lg:bg-none lg:p-0 lg:pt-1">
      <div className="flex items-end justify-center gap-4 sm:gap-6" role="group" aria-label={`Actions for ${name}`}>
        <RoundAction label="Pass" onClick={onPass} disabled={busy} loading={pendingKind === "PASS"} className="size-16 bg-white text-coral-ink ring-1 ring-ink/10 hover:bg-coral-tint" ariaLabel={`Pass on ${name}`}>
          <X className="size-7" strokeWidth={2.5} />
        </RoundAction>
        <RoundAction
          label={saved ? "Saved" : "Save"}
          onClick={onSave}
          disabled={busy}
          loading={pendingKind === "SAVE"}
          className="size-12 bg-white text-lavender-ink ring-1 ring-ink/10 hover:bg-lavender-tint"
          ariaLabel={saved ? `Remove ${name} from saved` : `Save ${name}`}
          pressed={saved}
        >
          {saved ? <BookmarkCheck className="size-5 fill-current" /> : <Bookmark className="size-5" />}
        </RoundAction>
        <div className="flex flex-col items-center gap-1.5">
          <Link
            href={profileHref}
            aria-label={`View ${name}'s full profile`}
            className="grid size-12 place-items-center rounded-full bg-white text-ink ring-1 ring-ink/10 transition-colors outline-none hover:bg-sand focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Info className="size-5" aria-hidden="true" />
          </Link>
          <span className="text-xs font-semibold text-ink-soft" aria-hidden="true">
            Profile
          </span>
        </div>
        <RoundAction label="Like" onClick={onLike} disabled={busy} loading={pendingKind === "LIKE"} className="size-16 bg-coral text-white shadow-lift hover:bg-coral-hover" ariaLabel={`Like ${name}`}>
          <Heart className="size-7 fill-current" />
        </RoundAction>
      </div>
    </div>
  );
}

function RoundAction({
  label,
  ariaLabel,
  onClick,
  disabled,
  loading,
  className,
  pressed,
  children,
}: {
  label: string;
  ariaLabel: string;
  onClick: () => void;
  disabled: boolean;
  loading: boolean;
  className: string;
  pressed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-pressed={pressed}
        aria-busy={loading || undefined}
        className={cn(
          "grid place-items-center rounded-full transition-[transform,background-color] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none",
          loading && "animate-pulse",
          className,
        )}
      >
        <span aria-hidden="true">{children}</span>
      </button>
      <span className="text-xs font-semibold text-ink-soft" aria-hidden="true">
        {label}
      </span>
    </div>
  );
}
