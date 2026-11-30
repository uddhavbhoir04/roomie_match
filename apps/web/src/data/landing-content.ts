import type { LucideIcon } from "lucide-react";
import {
  BadgeCheck,
  BedDouble,
  Briefcase,
  CalendarCheck,
  CigaretteOff,
  ClipboardList,
  Clock,
  Flag,
  HeartHandshake,
  House,
  IdCard,
  Lock,
  MessagesSquare,
  Moon,
  Palette,
  PartyPopper,
  PawPrint,
  Scale,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Smile,
  SprayCan,
  Timer,
  Utensils,
  Wallet,
} from "lucide-react";

import type { PreferenceImportance } from "@/types/roommate";

export interface IconItem {
  icon: LucideIcon;
  title: string;
  description: string;
}

/* ---------- C. Problem ---------- */

export interface ConflictItem extends IconItem {
  quote: string;
}

export const conflicts: ConflictItem[] = [
  {
    icon: Moon,
    title: "Different sleep schedules",
    description: "One of you is up at 6 for the gym. The other is gaming at 2 AM.",
    quote: "I start work at 8. He logs off at 3.",
  },
  {
    icon: SprayCan,
    title: "Messy living spaces",
    description: "Dishes in the sink for days, and nobody agrees on whose turn it is.",
    quote: "I clean daily. She cleans… eventually.",
  },
  {
    icon: PartyPopper,
    title: "Unexpected parties",
    description: "A quiet Thursday suddenly becomes a house party you never agreed to.",
    quote: "Ten guests. On a weeknight. Again.",
  },
  {
    icon: Wallet,
    title: "Different budgets",
    description: "Arguments over rent splits, Wi-Fi plans, house help and the AC bill.",
    quote: "Why are we paying for a cook I never use?",
  },
  {
    icon: CigaretteOff,
    title: "Smoking conflicts",
    description: "Smoke on the balcony drifting into your room — every single evening.",
    quote: "I'm allergic. Nobody asked before I moved in.",
  },
];

/* ---------- D. How it works ---------- */

export const steps: IconItem[] = [
  {
    icon: ClipboardList,
    title: "Create your profile",
    description: "Add the basics — who you are, where you work or study, and the areas you want to live in.",
  },
  {
    icon: SlidersHorizontal,
    title: "Share your lifestyle",
    description: "Tell us how you live: sleep, cleaning, food, guests, pets — and which of these are non-negotiable.",
  },
  {
    icon: Search,
    title: "Find compatible roommates",
    description: "Browse people whose habits, budget and location fit yours, with a clear compatibility breakdown.",
  },
  {
    icon: HeartHandshake,
    title: "Connect, meet and decide",
    description: "Match, chat, meet in person and visit the flat together before you sign anything.",
  },
];

/* ---------- E. Lifestyle matching ---------- */

export interface LifestyleCategory {
  icon: LucideIcon;
  label: string;
  example: string;
}

export const lifestyleCategories: LifestyleCategory[] = [
  { icon: BedDouble, label: "Sleep schedule", example: "Lights out by 11 PM" },
  { icon: SprayCan, label: "Cleaning habits", example: "Tidy up daily" },
  { icon: Wallet, label: "Budget", example: "₹15k – ₹20k / month" },
  { icon: Utensils, label: "Food", example: "Vegetarian kitchen" },
  { icon: PawPrint, label: "Pets", example: "Cat-friendly home" },
  { icon: CigaretteOff, label: "Smoking", example: "No smoking indoors" },
  { icon: Palette, label: "Hobbies", example: "Music, fitness, reading" },
  { icon: Lock, label: "Privacy", example: "Guests on weekends only" },
];

export interface ImportanceLevel {
  level: PreferenceImportance;
  label: string;
  description: string;
}

export const importanceLevels: ImportanceLevel[] = [
  {
    level: "flexible",
    label: "Flexible",
    description: "Nice to have. Small influence on your score.",
  },
  {
    level: "important",
    label: "Important",
    description: "Weighs heavily when ranking people for you.",
  },
  {
    level: "non_negotiable",
    label: "Non-negotiable",
    description: "A hard filter. People who don't fit won't be shown.",
  },
];

/** Illustrative preference set used to explain the concept on the landing page. */
export const samplePreferences: {
  label: string;
  value: string;
  importance: PreferenceImportance;
}[] = [
  { label: "Smoking", value: "Never indoors", importance: "non_negotiable" },
  { label: "Bedtime", value: "Around 11 PM", importance: "important" },
  { label: "Cleaning", value: "Daily", importance: "important" },
  { label: "Guests", value: "Occasionally", importance: "flexible" },
];

/* ---------- G. Trust & safety (all planned, none live in Phase 1) ---------- */

export const safetyFeatures: IconItem[] = [
  {
    icon: Smartphone,
    title: "Phone verification",
    description: "Every account will confirm a working Indian mobile number with a one-time code.",
  },
  {
    icon: IdCard,
    title: "Identity verification",
    description: "Optional ID checks through a regulated partner. Your documents are never shown on your profile.",
  },
  {
    icon: BadgeCheck,
    title: "Verified property listings",
    description: "Listings checked for ownership and accuracy before they get a verified badge.",
  },
  {
    icon: CalendarCheck,
    title: "Safe first meetings",
    description: "Schedule meetups in public places and share plans with someone you trust.",
  },
  {
    icon: Flag,
    title: "Report and block",
    description: "Block anyone instantly and report behaviour that breaks our community guidelines.",
  },
];

/* ---------- H. Benefits ---------- */

export const benefits: IconItem[] = [
  {
    icon: Smile,
    title: "Fewer conflicts, calmer evenings",
    description: "Agree on the things that matter before you move in, not three months into an 11-month agreement.",
  },
  {
    icon: Timer,
    title: "Less time scrolling groups",
    description: "Skip endless WhatsApp and Facebook threads. See people who already fit your basics.",
  },
  {
    icon: Scale,
    title: "Budget clarity from day one",
    description: "Only see people whose rent range overlaps with yours, so money talks are easy.",
  },
  {
    icon: Briefcase,
    title: "Routines that fit together",
    description: "Work-from-home, night shifts or 9-to-6 — find someone whose day works with yours.",
  },
  {
    icon: House,
    title: "A home, not just a room",
    description: "Living with someone compatible is the difference between surviving a flat and enjoying it.",
  },
  {
    icon: Clock,
    title: "Built for Mumbai first",
    description: "Designed around how Mumbai rents: shared flats, long commutes and 11-month agreements.",
  },
];

export const heroChips = [
  { label: "Sleeps by 11 PM", icon: Moon },
  { label: "Non-smoker", icon: CigaretteOff },
  { label: "Budget ₹18k–22k", icon: Wallet },
  { label: "Chats welcome", icon: MessagesSquare },
  { label: "Verified soon", icon: ShieldCheck },
] as const;
