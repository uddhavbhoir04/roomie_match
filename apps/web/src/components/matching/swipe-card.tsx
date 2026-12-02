"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform, type PanInfo } from "motion/react";
import { Heart, X } from "lucide-react";
import { useRef } from "react";

import type { DiscoveryAction, ProfileCard } from "@/schemas/matching";

import { DiscoveryCard } from "./discovery-card";

/** Distance (px) or flick velocity (px/s) that counts as a decision. */
const SWIPE_DISTANCE = 110;
const SWIPE_VELOCITY = 600;
/** Where the card waits while the server confirms the action. */
const HOLD_OFFSET = 90;

export const exitVariants = {
  exit: (dir: number) => ({
    x: dir * 640,
    rotate: dir * 18,
    opacity: 0,
    transition: { duration: 0.32, ease: [0.4, 0, 1, 1] as const },
  }),
  exitReduced: { opacity: 0, transition: { duration: 0.15 } },
};

/**
 * A draggable discovery card (mouse + touch). Dragging past the threshold triggers LIKE/PASS;
 * the card waits at the edge until the server confirms, then leaves via the parent's AnimatePresence.
 * On failure it springs back. Buttons and keyboard shortcuts in the parent do the same thing.
 */
export function SwipeCard({
  profile,
  pendingAction,
  disabled,
  onDecide,
  describedBy,
}: {
  profile: ProfileCard;
  pendingAction: DiscoveryAction | null;
  disabled: boolean;
  /** Resolves true when the server accepted the action (the card is then removed by the parent). */
  onDecide: (action: DiscoveryAction) => Promise<boolean>;
  describedBy?: string;
}) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-320, 0, 320], [-10, 0, 10]);
  const likeOpacity = useTransform(x, [20, SWIPE_DISTANCE], [0, 1]);
  const passOpacity = useTransform(x, [-SWIPE_DISTANCE, -20], [1, 0]);
  const deciding = useRef(false);

  async function handleDragEnd(_: unknown, info: PanInfo) {
    if (deciding.current) return;
    const dir = info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY ? 1 : info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY ? -1 : 0;
    if (dir === 0 || disabled) {
      void animate(x, 0, { type: "spring", stiffness: 500, damping: 35 });
      return;
    }
    deciding.current = true;
    void animate(x, dir * HOLD_OFFSET, { type: "spring", stiffness: 400, damping: 35 });
    const accepted = await onDecide(dir === 1 ? "LIKE" : "PASS");
    deciding.current = false;
    // Accepted → the parent unmounts this card and AnimatePresence flies it out from here.
    if (!accepted) void animate(x, 0, { type: "spring", stiffness: 500, damping: 35 });
  }

  return (
    <motion.div
      className="relative h-full touch-pan-y select-none"
      style={{ x, rotate: reduce ? 0 : rotate }}
      drag={disabled ? false : "x"}
      dragMomentum={false}
      dragElastic={0.6}
      onDragEnd={handleDragEnd}
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: reduce ? 0.15 : 0.25 } }}
      exit={reduce ? "exitReduced" : "exit"}
      variants={exitVariants}
      aria-describedby={describedBy}
      whileDrag={{ cursor: "grabbing" }}
      data-testid="swipe-card"
    >
      <DiscoveryCard profile={profile} priority className="cursor-grab" />

      <Stamp tone="like" opacity={pendingAction === "LIKE" ? 1 : likeOpacity} />
      <Stamp tone="pass" opacity={pendingAction === "PASS" ? 1 : passOpacity} />
    </motion.div>
  );
}

function Stamp({ tone, opacity }: { tone: "like" | "pass"; opacity: number | ReturnType<typeof useTransform<number, number>> }) {
  const like = tone === "like";
  return (
    <motion.div
      aria-hidden="true"
      style={{ opacity }}
      className={
        like
          ? "pointer-events-none absolute top-[4.5rem] left-5 flex -rotate-12 items-center gap-1.5 rounded-xl border-[3px] border-green bg-white/90 px-3 py-1 font-heading text-xl font-extrabold tracking-wide text-green-ink"
          : "pointer-events-none absolute top-[4.5rem] right-5 flex rotate-12 items-center gap-1.5 rounded-xl border-[3px] border-coral bg-white/90 px-3 py-1 font-heading text-xl font-extrabold tracking-wide text-coral-ink"
      }
    >
      {like ? <Heart className="size-5 fill-current" /> : <X className="size-5" strokeWidth={3} />}
      {like ? "LIKE" : "PASS"}
    </motion.div>
  );
}
