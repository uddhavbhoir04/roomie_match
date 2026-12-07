import { z } from "zod";

import {
  CLEANING_FREQUENCIES,
  DRINKING_HABITS,
  FOOD_PREFERENCES,
  GENDERS,
  GUEST_FREQUENCIES,
  NOISE_PREFERENCES,
  PARTY_FREQUENCIES,
  PET_PREFERENCES,
  PRIVACY_PREFERENCES,
  ROOM_REQUIREMENTS,
  SMOKING_HABITS,
  TEMPERATURE_PREFERENCES,
  WORK_MODES,
} from "@/constants/enums";

/**
 * Runtime validation of the Phase 3A discovery & matching responses.
 * Contract: apps/api/README.md → "Discovery & matching (Phase 3A)" and
 * apps/api/src/modules/matching/profile-card.serializer.ts.
 * Only fields the API actually returns are declared — nothing is invented.
 */

const nullableEnum = <T extends readonly [string, ...string[]]>(values: T) => z.enum(values).nullable();

/** Order and keys match CATEGORY_WEIGHTS in apps/api/src/modules/matching/matching.config.ts. */
export const CATEGORY_KEYS = [
  "sleep",
  "cleaning",
  "budget",
  "smokingDrinking",
  "guestsParties",
  "workRoutine",
  "food",
  "pets",
  "hobbies",
] as const;
export type CategoryKey = (typeof CATEGORY_KEYS)[number];

export const compatibilitySchema = z.object({
  compatibilityScore: z.number(),
  /** `null` when either user hasn't answered that part (counted as a neutral 50 by the server). */
  breakdown: z.object(Object.fromEntries(CATEGORY_KEYS.map((k) => [k, z.number().nullable()])) as Record<CategoryKey, z.ZodNullable<z.ZodNumber>>),
  strengths: z.array(z.string()),
  potentialConflicts: z.array(z.string()),
  explanation: z.string(),
  missingCategories: z.array(z.string()),
});

export const cardLifestyleSchema = z.object({
  sleepTime: z.string().nullable(),
  wakeUpTime: z.string().nullable(),
  cleaningFrequency: nullableEnum(CLEANING_FREQUENCIES),
  smokingHabit: nullableEnum(SMOKING_HABITS),
  drinkingHabit: nullableEnum(DRINKING_HABITS),
  workMode: nullableEnum(WORK_MODES),
  guestFrequency: nullableEnum(GUEST_FREQUENCIES),
  partyFrequency: nullableEnum(PARTY_FREQUENCIES),
  noisePreference: nullableEnum(NOISE_PREFERENCES),
  petPreference: nullableEnum(PET_PREFERENCES),
  privacyPreference: nullableEnum(PRIVACY_PREFERENCES),
  temperaturePreference: nullableEnum(TEMPERATURE_PREFERENCES),
  hobbies: z.array(z.string()),
});

/** Another user's public card. Never contains email, phone or internal ids. */
export const profileCardSchema = z.object({
  userId: z.string(),
  displayName: z.string(),
  profileImage: z.string().nullable(),
  age: z.number().nullable(),
  gender: nullableEnum(GENDERS),
  occupation: z.string().nullable(),
  /** Present only once the two users have matched. */
  companyName: z.string().nullable().optional(),
  bio: z.string().nullable(),
  foodPreference: nullableEnum(FOOD_PREFERENCES),
  roomRequirement: nullableEnum(ROOM_REQUIREMENTS),
  moveInDate: z.string().nullable(),
  budgetMin: z.number().nullable(),
  budgetMax: z.number().nullable(),
  currency: z.literal("INR"),
  city: z.string().nullable(),
  preferredLocalities: z.array(z.string()),
  lifestyle: cardLifestyleSchema.nullable(),
  compatibility: compatibilitySchema.optional(),
});

export const paginationSchema = z.object({
  page: z.number(),
  limit: z.number(),
  total: z.number(),
  totalPages: z.number(),
});

export const discoveryResponseSchema = z.object({
  profiles: z.array(profileCardSchema),
  pagination: paginationSchema,
});

export const ACTIONS = ["LIKE", "PASS"] as const;
export type DiscoveryAction = (typeof ACTIONS)[number];

export const profileDetailSchema = z.object({
  profile: profileCardSchema,
  myAction: z.enum(ACTIONS).nullable(),
  isSaved: z.boolean(),
  matchId: z.string().nullable(),
});

export const actionResponseSchema = z.object({
  action: z.enum(ACTIONS),
  isMatch: z.boolean(),
  match: z
    .object({
      matchId: z.string(),
      conversationId: z.string().optional(),
      compatibilityScore: z.number(),
      matchedAt: z.string(),
    })
    .nullable(),
});

export const statsSchema = z.object({
  totalLikesReceived: z.number(),
  totalMatches: z.number(),
  totalProfilesViewed: z.number(),
  totalSavedProfiles: z.number(),
});

export const MATCH_STATUSES = ["active", "unmatched", "blocked"] as const;

export const matchSummarySchema = z.object({
  matchId: z.string(),
  conversationId: z.string().nullable().optional(),
  status: z.enum(MATCH_STATUSES),
  compatibilityScoreAtMatch: z.number(),
  matchedAt: z.string(),
  endedAt: z.string().nullable(),
  /** `null` while the match is active (nobody ended it). */
  endedByMe: z.boolean().nullable(),
});

export const matchListItemSchema = matchSummarySchema.extend({ user: profileCardSchema });

export const matchListSchema = z.object({
  matches: z.array(matchListItemSchema),
  pagination: paginationSchema,
});

export const matchDetailSchema = z.object({
  match: matchSummarySchema.extend({
    /** Live breakdown from current answers; `compatibilityScoreAtMatch` keeps the snapshot. */
    compatibility: compatibilitySchema,
    user: profileCardSchema,
  }),
});

export const unmatchSchema = z.object({ match: matchSummarySchema });

export const savedItemSchema = z.object({ savedAt: z.string(), user: profileCardSchema });

export const savedListSchema = z.object({
  profiles: z.array(savedItemSchema),
  pagination: paginationSchema,
});

/** POST /saved-profiles/:userId returns the saved item itself as `data`. */
export const saveResponseSchema = savedItemSchema;

export type Compatibility = z.infer<typeof compatibilitySchema>;
export type ProfileCard = z.infer<typeof profileCardSchema>;
export type CardLifestyle = z.infer<typeof cardLifestyleSchema>;
export type Pagination = z.infer<typeof paginationSchema>;
export type DiscoveryResponse = z.infer<typeof discoveryResponseSchema>;
export type ProfileDetail = z.infer<typeof profileDetailSchema>;
export type ActionResult = z.infer<typeof actionResponseSchema>;
export type DiscoveryStats = z.infer<typeof statsSchema>;
export type MatchSummary = z.infer<typeof matchSummarySchema>;
export type MatchListItem = z.infer<typeof matchListItemSchema>;
export type MatchDetail = z.infer<typeof matchDetailSchema>["match"];
export type SavedItem = z.infer<typeof savedItemSchema>;
