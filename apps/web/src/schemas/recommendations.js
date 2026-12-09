import { z } from "zod";
import { paginationSchema, profileCardSchema } from "./matching";

export const ADVANCED_CATEGORY_KEYS = [
  "sleep",
  "cleaning",
  "budget",
  "location",
  "smokingDrinking",
  "guestsParties",
  "workRoutine",
  "moveIn",
  "food",
  "pets",
  "privacy",
  "hobbies",
];

export const FEEDBACK_VALUES = ["RELEVANT", "NOT_RELEVANT", "INTERESTED", "NOT_INTERESTED"];
export const FEEDBACK_REASONS = [
  "LOCATION_TOO_FAR",
  "BUDGET_MISMATCH",
  "LIFESTYLE_MISMATCH",
  "MOVE_IN_DATE_MISMATCH",
  "OTHER",
];

export const ASSISTED_STATUSES = [
  "REQUESTED",
  "UNDER_REVIEW",
  "SUGGESTED",
  "ACCEPTED",
  "DECLINED",
  "CLOSED",
];

export const locationCompatibilitySchema = z.object({
  score: z.number().nullable(),
  status: z.enum(["EXACT", "NEARBY", "SAME_CITY", "DIFFERENT_CITY", "UNKNOWN"]),
  sharedLocalities: z.array(z.string()),
  distanceKm: z.number().nullable(),
});

export const budgetCompatibilitySchema = z.object({
  score: z.number().nullable(),
  overlapMin: z.number().nullable(),
  overlapMax: z.number().nullable(),
  overlapAmount: z.number().nullable(),
  comparable: z.boolean(),
});

export const moveInCompatibilitySchema = z.object({
  score: z.number().nullable(),
  status: z.enum(["ALIGNED", "CLOSE", "FLEXIBLE", "FAR", "UNKNOWN"]),
  daysApart: z.number().nullable(),
});

export const advancedBreakdownSchema = z.object(
  Object.fromEntries(ADVANCED_CATEGORY_KEYS.map((k) => [k, z.number().nullable()])),
);

export const recommendationItemSchema = z.object({
  profile: profileCardSchema,
  compatibilityScore: z.number(),
  breakdown: advancedBreakdownSchema,
  strengths: z.array(z.string()),
  potentialConflicts: z.array(z.string()),
  locationCompatibility: locationCompatibilitySchema,
  budgetCompatibility: budgetCompatibilitySchema,
  moveInCompatibility: moveInCompatibilitySchema,
  explanation: z.string(),
  feedback: z.enum(FEEDBACK_VALUES).nullable(),
});

export const recommendationsResponseSchema = z.object({
  recommendations: z.array(recommendationItemSchema),
  pagination: paginationSchema,
});

export const compatibilityDetailResponseSchema = z.object({
  targetUserId: z.string(),
  profile: profileCardSchema,
  compatibilityScore: z.number(),
  isEligible: z.boolean(),
  hardConflicts: z.array(z.string()),
  breakdown: advancedBreakdownSchema,
  locationCompatibility: locationCompatibilitySchema,
  budgetCompatibility: budgetCompatibilitySchema,
  moveInCompatibility: moveInCompatibilitySchema,
  strengths: z.array(z.string()),
  potentialConflicts: z.array(z.string()),
  explanation: z.string(),
  missingCategories: z.array(z.string()),
});

export const feedbackResponseSchema = z.object({
  targetUserId: z.string(),
  feedback: z.enum(FEEDBACK_VALUES),
  reason: z.string().nullable(),
  updatedAt: z.string(),
});

export const assistedRequestSchema = z.object({
  requestId: z.string(),
  status: z.enum(ASSISTED_STATUSES),
  preferredCity: z.string().nullable(),
  preferredLocalities: z.array(z.string()),
  budgetMin: z.number().nullable(),
  budgetMax: z.number().nullable(),
  moveInDate: z.string().nullable(),
  notes: z.string().nullable(),
  adminNotes: z.string().nullable().optional(),
  requesterDecision: z.enum(["PENDING", "ACCEPTED", "DECLINED"]),
  suggestedUserDecision: z.enum(["PENDING", "ACCEPTED", "DECLINED"]),
  requester: profileCardSchema.nullable(),
  suggestedUser: profileCardSchema.nullable(),
  compatibility: z
    .object({
      compatibilityScore: z.number(),
      isEligible: z.boolean(),
      explanation: z.string(),
    })
    .nullable(),
  reviewedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const assistedRequestSingleResponseSchema = z.object({
  request: assistedRequestSchema,
});

export const assistedRequestsListResponseSchema = z.object({
  requests: z.array(assistedRequestSchema),
  pagination: paginationSchema,
});

export const assistedRespondResponseSchema = z.object({
  request: assistedRequestSchema,
  requiresMutualLike: z.boolean(),
});
