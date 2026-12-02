import { z } from "zod";

import {
  DRINKING_HABITS,
  PET_PREFERENCES,
  SMOKING_HABITS,
  WORK_MODES,
} from "../../constants/lifestyle.js";
import { CITY_SLUGS, SUPPORTED_LOCATIONS } from "../../config/locations.js";
import { publicUserId } from "../matching/matching.validators.js";
import { paginationQuery } from "../../utils/pagination.js";

/** "smoking=never,outside_only" or repeated params → deduplicated enum list. */
const enumList = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .union([z.string(), z.array(z.string())])
    .transform((v) => (Array.isArray(v) ? v : [v]).flatMap((s) => s.split(",")).map((s) => s.trim()).filter(Boolean))
    .pipe(z.array(z.enum(values)).max(values.length))
    .transform((arr) => [...new Set(arr)]);

/** Accepts a slug or a label, any case: "Mumbai", "mumbai". */
const city = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const norm = v.toLowerCase().replace(/\s+/g, "-");
    const slug = CITY_SLUGS.find((s) => s === norm || SUPPORTED_LOCATIONS[s].label.toLowerCase() === v.toLowerCase());
    if (!slug) {
      ctx.addIssue({ code: "custom", message: `Unsupported city. Supported: ${CITY_SLUGS.join(", ")}` });
      return z.NEVER;
    }
    return slug;
  });

const budget = z.coerce.number().int().min(0).max(1_000_000);
const percent = z.coerce.number().int().min(0).max(100);

export const discoveryQuerySchema = z
  .object({
    ...paginationQuery,
    city: city.optional(),
    locality: z.string().trim().toLowerCase().max(60).optional(),
    minBudget: budget.optional(),
    maxBudget: budget.optional(),
    minCompatibility: percent.optional(),
    maxCompatibility: percent.optional(),
    sleepTime: z.enum(["early", "regular", "late"]).optional(),
    smokingHabit: enumList(SMOKING_HABITS).optional(),
    drinkingHabit: enumList(DRINKING_HABITS).optional(),
    workMode: enumList(WORK_MODES).optional(),
    petPreference: enumList(PET_PREFERENCES).optional(),
    sortBy: z.enum(["compatibility", "newest", "moveInDate"]).default("compatibility"),
  })
  .refine((q) => q.minBudget === undefined || q.maxBudget === undefined || q.minBudget <= q.maxBudget, {
    message: "minBudget must be less than or equal to maxBudget",
    path: ["minBudget"],
  })
  .refine(
    (q) => q.minCompatibility === undefined || q.maxCompatibility === undefined || q.minCompatibility <= q.maxCompatibility,
    { message: "minCompatibility must be less than or equal to maxCompatibility", path: ["minCompatibility"] },
  );

export type DiscoveryQuery = z.infer<typeof discoveryQuerySchema>;

/** Body of POST /discovery/action. Anything else (e.g. a client-sent score) is rejected. */
export const discoveryActionSchema = z.strictObject({
  targetUserId: publicUserId,
  action: z
    .string()
    .transform((v) => v.toUpperCase())
    .pipe(z.enum(["LIKE", "PASS"], "action must be LIKE or PASS")),
});

export type DiscoveryActionInput = z.infer<typeof discoveryActionSchema>;
