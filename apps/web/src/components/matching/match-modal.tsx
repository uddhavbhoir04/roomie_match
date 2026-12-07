"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Heart, MessageCircle } from "lucide-react";
import { useLayoutEffect } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { chatRoute, matchRoute } from "@/lib/routes";
import type { MatchEvent } from "@/hooks/use-profile-actions";

import { ProfilePhoto } from "./profile-photo";

/**
 * "It's a Match!" — shown only after the server responds with `isMatch: true`.
 * Chat arrives in Phase 4, so the conversation CTA opens the match page, which says so.
 */
export function MatchModal({
  event,
  viewer,
  onClose,
}: {
  event: MatchEvent | null;
  viewer: { name: string; photo: string | null };
  onClose: () => void;
}) {
  const reduce = useReducedMotion();

  // Pages are kept alive (hidden) across navigations — don't reopen a stale modal on return.
  useLayoutEffect(() => onClose, [onClose]);

  const strengths = event?.profile.compatibility?.strengths ?? [];

  return (
    <Dialog open={event !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-w-[calc(100%-2rem)] grid-cols-1 overflow-hidden rounded-[1.75rem] p-0 sm:max-w-md">
        {event ? (
          <div className="min-w-0 bg-[radial-gradient(circle_at_50%_0%,var(--rm-coral-tint),transparent_60%)] px-5 pt-8 pb-6 text-center sm:px-8">
            <div className="relative mx-auto flex h-28 w-56 items-center justify-center" aria-hidden="true">
              <motion.div
                initial={reduce ? false : { x: -24, rotate: -14, opacity: 0 }}
                animate={{ x: 0, rotate: -8, opacity: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 18 }}
                className="absolute left-4"
              >
                <ProfilePhoto name={viewer.name} src={viewer.photo} alt="" className="size-24 rounded-3xl ring-4 ring-white" initialsClassName="text-3xl" />
              </motion.div>
              <motion.div
                initial={reduce ? false : { x: 24, rotate: 14, opacity: 0 }}
                animate={{ x: 0, rotate: 8, opacity: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.05 }}
                className="absolute right-4"
              >
                <ProfilePhoto
                  name={event.profile.displayName}
                  src={event.profile.profileImage}
                  alt=""
                  className="size-24 rounded-3xl ring-4 ring-white"
                  initialsClassName="text-3xl"
                />
              </motion.div>
              <motion.span
                initial={reduce ? false : { scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 420, damping: 14, delay: 0.2 }}
                className="relative z-10 grid size-12 place-items-center rounded-full bg-coral text-white shadow-lift"
              >
                <Heart className="size-6 fill-current" />
              </motion.span>
            </div>

            <DialogTitle className="mt-5 font-heading text-3xl font-extrabold text-ink">It&apos;s a Match!</DialogTitle>
            <DialogDescription className="mt-1.5 text-base text-ink-soft">
              You both think you could make great flatmates.
            </DialogDescription>

            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-green-tint px-4 py-1.5 text-sm font-bold text-green-ink">
              {event.compatibilityScore}% compatible with {event.profile.displayName}
            </p>

            {strengths.length ? (
              <ul className="mt-4 flex flex-wrap justify-center gap-1.5" aria-label="What you have in common">
                {strengths.map((s) => (
                  <li key={s} className="max-w-full rounded-full bg-white px-3 py-1 text-xs font-medium text-ink ring-1 ring-ink/10">
                    {s}
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="mt-6 space-y-2.5">
              <Button asChild size="xl" className="w-full">
                <Link
                  href={event.conversationId ? chatRoute(event.conversationId) : matchRoute(event.matchId)}
                  onClick={onClose}
                >
                  <MessageCircle data-icon="inline-start" aria-hidden="true" />
                  Message {event.profile.displayName}
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="w-full">
                <Link href={matchRoute(event.matchId)} onClick={onClose}>
                  View match details
                </Link>
              </Button>
              <Button type="button" variant="ghost" size="lg" className="w-full" onClick={onClose}>
                Keep discovering
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
