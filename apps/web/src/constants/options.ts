import type { LucideIcon } from "lucide-react";
import {
  Armchair,
  Ban,
  Briefcase,
  Building2,
  Cat,
  CigaretteOff,
  Cigarette,
  Clock,
  Dog,
  Flame,
  GlassWater,
  GraduationCap,
  HeartHandshake,
  HousePlus,
  Laptop,
  Leaf,
  Lock,
  Moon,
  Music,
  PartyPopper,
  PawPrint,
  Scale,
  Search,
  Shuffle,
  Snowflake,
  Sparkles,
  SprayCan,
  Sun,
  Thermometer,
  Users,
  Volume1,
  Volume2,
  VolumeX,
  Wine,
} from "lucide-react";

import type {
  CLEANING_FREQUENCIES,
  DRINKING_HABITS,
  FOOD_PREFERENCES,
  GENDERS,
  GUEST_FREQUENCIES,
  IMPORTANCE_LEVELS,
  NOISE_PREFERENCES,
  PARTY_FREQUENCIES,
  PET_PREFERENCES,
  PreferenceKey,
  PRIVACY_PREFERENCES,
  ROOM_REQUIREMENTS,
  ROOMMATE_GENDERS,
  SMOKING_HABITS,
  TEMPERATURE_PREFERENCES,
  WORK_MODES,
} from "./enums";

export interface Option<V extends string = string> {
  value: V;
  label: string;
  description?: string;
  icon?: LucideIcon;
}

type Options<T extends readonly string[]> = Option<T[number]>[];

export const GENDER_OPTIONS: Options<typeof GENDERS> = [
  { value: "female", label: "Woman" },
  { value: "male", label: "Man" },
  { value: "non_binary", label: "Non-binary" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

export const FOOD_OPTIONS: Options<typeof FOOD_PREFERENCES> = [
  { value: "vegetarian", label: "Vegetarian", icon: Leaf },
  { value: "eggetarian", label: "Eggetarian" },
  { value: "non_vegetarian", label: "Non-vegetarian" },
  { value: "vegan", label: "Vegan" },
  { value: "jain", label: "Jain" },
  { value: "no_preference", label: "No preference" },
];

export const ROOM_REQUIREMENT_OPTIONS: Options<typeof ROOM_REQUIREMENTS> = [
  { value: "looking_for_room", label: "I need a room", description: "Looking to move into a shared flat", icon: Search },
  { value: "have_room", label: "I have a room", description: "I have a flat and need a flatmate", icon: HousePlus },
  { value: "either", label: "Either works", description: "Open to both", icon: Shuffle },
];

export const WORK_MODE_OPTIONS: Options<typeof WORK_MODES> = [
  { value: "office", label: "Office", description: "Out most weekdays", icon: Building2 },
  { value: "hybrid", label: "Hybrid", description: "Some days at home", icon: Briefcase },
  { value: "remote", label: "Work from home", description: "Home most of the day", icon: Laptop },
  { value: "night_shift", label: "Night shifts", description: "Sleep during the day", icon: Moon },
  { value: "student", label: "Student", description: "Classes and study", icon: GraduationCap },
  { value: "irregular", label: "It varies", description: "No fixed routine", icon: Shuffle },
];

export const NOISE_OPTIONS: Options<typeof NOISE_PREFERENCES> = [
  { value: "quiet", label: "Quiet home", description: "Calm evenings, low volume", icon: VolumeX },
  { value: "moderate", label: "Moderately active", description: "Some music and chatter is fine", icon: Volume1 },
  { value: "lively", label: "Lively", description: "Music, people, energy", icon: Volume2 },
];

export const CLEANING_OPTIONS: Options<typeof CLEANING_FREQUENCIES> = [
  { value: "daily", label: "Every day", description: "Tidy as I go", icon: Sparkles },
  { value: "every_few_days", label: "Every few days", description: "Regular tidy-ups", icon: SprayCan },
  { value: "weekly", label: "Once a week", description: "A proper weekly clean", icon: Clock },
  { value: "rarely", label: "Rarely", description: "Cleaning isn't a priority", icon: Armchair },
];

export const SMOKING_OPTIONS: Options<typeof SMOKING_HABITS> = [
  { value: "never", label: "Never", description: "I don't smoke", icon: CigaretteOff },
  { value: "outside_only", label: "Outside only", description: "Balcony or outdoors", icon: Cigarette },
  { value: "occasionally", label: "Occasionally", description: "Now and then", icon: Cigarette },
  { value: "regularly", label: "Regularly", description: "Most days", icon: Cigarette },
];

export const DRINKING_OPTIONS: Options<typeof DRINKING_HABITS> = [
  { value: "never", label: "Never", description: "I don't drink", icon: GlassWater },
  { value: "occasionally", label: "Occasionally", description: "Once in a while", icon: Wine },
  { value: "socially", label: "Socially", description: "With friends, weekends", icon: Wine },
  { value: "regularly", label: "Regularly", description: "Most weeks", icon: Wine },
];

export const GUEST_OPTIONS: Options<typeof GUEST_FREQUENCIES> = [
  { value: "never", label: "Never", description: "Home is just for us", icon: Lock },
  { value: "rarely", label: "Rarely", description: "A few times a year", icon: Users },
  { value: "occasionally", label: "Occasionally", description: "A couple of times a month", icon: Users },
  { value: "often", label: "Often", description: "Friends over most weeks", icon: Users },
];

export const PARTY_OPTIONS: Options<typeof PARTY_FREQUENCIES> = [
  { value: "never", label: "Never", description: "No parties at home", icon: Ban },
  { value: "rarely", label: "Rarely", description: "Birthdays and special days", icon: PartyPopper },
  { value: "occasionally", label: "Occasionally", description: "Once a month or so", icon: PartyPopper },
  { value: "often", label: "Often", description: "I love hosting", icon: Music },
];

export const PET_OPTIONS: Options<typeof PET_PREFERENCES> = [
  { value: "have_pets", label: "I have pets", description: "They're moving in with me", icon: Dog },
  { value: "love_pets", label: "Love pets", description: "The more the merrier", icon: PawPrint },
  { value: "ok_with_pets", label: "Okay with pets", description: "Fine if they're well behaved", icon: Cat },
  { value: "no_pets", label: "Prefer no pets", description: "I'd rather not live with pets", icon: Ban },
  { value: "allergic", label: "Allergic", description: "Pets aren't possible for me", icon: Ban },
];

export const PRIVACY_OPTIONS: Options<typeof PRIVACY_PREFERENCES> = [
  { value: "very_private", label: "Very private", description: "I keep to myself", icon: Lock },
  { value: "balanced", label: "Balanced", description: "Friendly, with personal space", icon: Scale },
  { value: "social", label: "Social", description: "Let's cook and hang out", icon: HeartHandshake },
];

export const TEMPERATURE_OPTIONS: Options<typeof TEMPERATURE_PREFERENCES> = [
  { value: "cool", label: "Cool / AC on", icon: Snowflake },
  { value: "moderate", label: "Moderate", icon: Thermometer },
  { value: "warm", label: "Warm", icon: Sun },
  { value: "no_preference", label: "No preference", icon: Flame },
];

export const ROOMMATE_GENDER_OPTIONS: Options<typeof ROOMMATE_GENDERS> = [
  { value: "any", label: "Anyone" },
  { value: "female", label: "Women only" },
  { value: "male", label: "Men only" },
];

export const IMPORTANCE_OPTIONS: Options<typeof IMPORTANCE_LEVELS> = [
  { value: "flexible", label: "Flexible", description: "Nice to have" },
  { value: "important", label: "Important", description: "Weighs on matching" },
  { value: "very_important", label: "Very important", description: "Weighs heavily" },
];

export const HOBBY_SUGGESTIONS = [
  "cooking",
  "fitness",
  "yoga",
  "running",
  "reading",
  "music",
  "gaming",
  "movies",
  "travel",
  "photography",
  "art",
  "dancing",
  "cricket",
  "football",
  "board games",
  "gardening",
] as const;

/** Label lookup for any enum value used in summaries. */
export const LABELS: Record<string, Record<string, string>> = {
  gender: Object.fromEntries(GENDER_OPTIONS.map((o) => [o.value, o.label])),
  foodPreference: Object.fromEntries(FOOD_OPTIONS.map((o) => [o.value, o.label])),
  roomRequirement: Object.fromEntries(ROOM_REQUIREMENT_OPTIONS.map((o) => [o.value, o.label])),
  workMode: Object.fromEntries(WORK_MODE_OPTIONS.map((o) => [o.value, o.label])),
  noisePreference: Object.fromEntries(NOISE_OPTIONS.map((o) => [o.value, o.label])),
  cleaningFrequency: Object.fromEntries(CLEANING_OPTIONS.map((o) => [o.value, o.label])),
  smokingHabit: Object.fromEntries(SMOKING_OPTIONS.map((o) => [o.value, o.label])),
  drinkingHabit: Object.fromEntries(DRINKING_OPTIONS.map((o) => [o.value, o.label])),
  guestFrequency: Object.fromEntries(GUEST_OPTIONS.map((o) => [o.value, o.label])),
  partyFrequency: Object.fromEntries(PARTY_OPTIONS.map((o) => [o.value, o.label])),
  petPreference: Object.fromEntries(PET_OPTIONS.map((o) => [o.value, o.label])),
  privacyPreference: Object.fromEntries(PRIVACY_OPTIONS.map((o) => [o.value, o.label])),
  temperaturePreference: Object.fromEntries(TEMPERATURE_OPTIONS.map((o) => [o.value, o.label])),
  importanceLevel: Object.fromEntries(IMPORTANCE_OPTIONS.map((o) => [o.value, o.label])),
  roommateGender: Object.fromEntries(ROOMMATE_GENDER_OPTIONS.map((o) => [o.value, o.label])),
};

export const labelFor = (group: keyof typeof LABELS, value: string | null | undefined) =>
  value ? (LABELS[group]?.[value] ?? value) : "—";

/** How each roommate preference is presented in Step 6 and on the profile. */
export interface PreferenceMeta {
  key: PreferenceKey;
  title: string;
  /** Prompt shown above the value editor. */
  prompt: string;
  kind: "time" | "choice" | "single" | "range";
  options?: Option[];
}

export const PREFERENCE_META: PreferenceMeta[] = [
  { key: "sleep_time", title: "Sleep schedule", prompt: "Roommate is usually asleep by", kind: "time" },
  { key: "wakeup_time", title: "Wake-up time", prompt: "Roommate usually wakes up around", kind: "time" },
  { key: "cleaning_frequency", title: "Cleanliness", prompt: "Acceptable cleaning habits", kind: "choice", options: CLEANING_OPTIONS },
  { key: "smoking_habit", title: "Smoking", prompt: "Acceptable smoking habits", kind: "choice", options: SMOKING_OPTIONS },
  { key: "drinking_habit", title: "Drinking", prompt: "Acceptable drinking habits", kind: "choice", options: DRINKING_OPTIONS },
  { key: "guest_frequency", title: "Guests", prompt: "Acceptable guest frequency", kind: "choice", options: GUEST_OPTIONS },
  { key: "party_frequency", title: "Parties", prompt: "Acceptable party frequency", kind: "choice", options: PARTY_OPTIONS },
  { key: "noise_preference", title: "Noise level", prompt: "Acceptable home atmosphere", kind: "choice", options: NOISE_OPTIONS },
  { key: "pet_preference", title: "Pets", prompt: "Acceptable attitudes to pets", kind: "choice", options: PET_OPTIONS },
  { key: "privacy_preference", title: "Privacy", prompt: "Acceptable privacy styles", kind: "choice", options: PRIVACY_OPTIONS },
  { key: "work_mode", title: "Work routine", prompt: "Acceptable work routines", kind: "choice", options: WORK_MODE_OPTIONS },
  { key: "food_preference", title: "Food at home", prompt: "Roommate food habits you're comfortable with", kind: "choice", options: FOOD_OPTIONS },
  { key: "roommate_gender", title: "Roommate gender", prompt: "I'd like to live with", kind: "single", options: ROOMMATE_GENDER_OPTIONS },
  { key: "roommate_age_range", title: "Roommate age", prompt: "Preferred age range", kind: "range" },
];

export const preferenceMeta = (key: string) => PREFERENCE_META.find((m) => m.key === key);
