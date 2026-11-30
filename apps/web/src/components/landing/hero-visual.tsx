"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { Check, CigaretteOff, Heart, Moon, Sparkles, X } from "lucide-react";

const ease = [0.22, 1, 0.36, 1] as const;

const sharedHabits = [
  { icon: Moon, label: "Both asleep by 11 PM" },
  { icon: CigaretteOff, label: "Smoke-free home" },
  { icon: Sparkles, label: "Tidy up daily" },
];

/**
 * Decorative product preview: a swipe-style card stack built from real UI primitives
 * (no stock photography). Uses fictional demo data.
 */
export function HeroVisual() {
  const reduce = useReducedMotion();
  const enter = (delay: number, y = 20) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.7, delay, ease },
        };

  return (
    <div
      role="img"
      aria-label="Preview of a RoomieMatch demo profile card showing a 92% lifestyle match with shared habits: asleep by 11 PM, smoke-free home and daily tidying."
      className="relative mx-auto w-full max-w-[26rem] select-none lg:max-w-[28rem]"
    >
      {/* Back card */}
      <motion.div
        aria-hidden="true"
        {...enter(0.1, 10)}
        className="absolute inset-x-6 top-6 bottom-10 rotate-[5deg] rounded-[2rem] bg-lavender/60"
      />
      <motion.div
        aria-hidden="true"
        {...enter(0.15, 10)}
        className="absolute inset-x-3 top-3 bottom-6 -rotate-[3deg] rounded-[2rem] bg-white/80 shadow-soft"
      />

      {/* Front card */}
      <motion.div
        aria-hidden="true"
        {...enter(0.2)}
        className="relative rounded-[2rem] bg-white p-4 shadow-lift ring-1 ring-ink/5"
      >
        <div className="relative aspect-[4/3.4] overflow-hidden rounded-[1.5rem] bg-coral-tint">
          <Image
            src="/avatars/aanya.svg"
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 28rem, 90vw"
            className="object-cover object-top"
          />
          <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-lavender-ink backdrop-blur">
            Demo profile
          </span>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/75 via-ink/30 to-transparent p-4 pt-12 text-white">
            <p className="font-heading text-2xl font-bold">Aanya, 26</p>
            <p className="text-sm text-white/90">Product Designer · Powai · ₹18k–22k</p>
          </div>
        </div>

        <ul className="mt-4 space-y-2.5 px-1">
          {sharedHabits.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-3 text-[0.9375rem] font-medium text-ink">
              <span className="grid size-8 place-items-center rounded-full bg-sand">
                <Icon className="size-4 text-ink" />
              </span>
              <span className="flex-1">{label}</span>
              <Check className="size-4 text-green" />
            </li>
          ))}
        </ul>

        <div className="mt-5 flex items-center justify-center gap-5 pb-1">
          <span className="grid size-14 place-items-center rounded-full bg-white text-ink-soft shadow-soft ring-1 ring-ink/10">
            <X className="size-6" />
          </span>
          <span className="grid size-16 place-items-center rounded-full bg-coral text-ink shadow-lift">
            <Heart className="size-7 fill-current" />
          </span>
        </div>
      </motion.div>

      {/* Floating chips */}
      <motion.div
        aria-hidden="true"
        {...enter(0.5)}
        className="absolute top-[38%] -left-2 flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 shadow-lift ring-1 ring-ink/5 sm:-left-10"
      >
        <span className="grid size-9 place-items-center rounded-full bg-green-tint font-heading text-sm font-bold text-green-ink">
          92
        </span>
        <span className="text-sm leading-tight">
          <span className="block font-semibold text-ink">Lifestyle match</span>
          <span className="block text-xs text-muted-foreground">Sample score</span>
        </span>
      </motion.div>

      <motion.div
        aria-hidden="true"
        {...enter(0.65)}
        className="absolute top-[14%] -right-2 max-w-[12.5rem] rounded-2xl bg-ink px-3.5 py-3 text-white shadow-lift sm:-right-8"
      >
        <p className="text-[0.6875rem] font-semibold tracking-wide text-lavender uppercase">
          Non-negotiable
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium">
          <CigaretteOff className="size-4 text-lavender" />
          No smoking indoors
        </p>
      </motion.div>
    </div>
  );
}
