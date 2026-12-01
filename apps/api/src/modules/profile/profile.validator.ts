import { z } from "zod";

import { CITY_SLUGS } from "../../config/locations.js";
import { FOOD_PREFERENCES, GENDERS, ROOM_REQUIREMENTS } from "../../constants/lifestyle.js";

const trimmed = (max: number) => z.string().trim().min(1, "Cannot be empty").max(max, `Must be at most ${max} characters`);
/** Upper bound keeps typos (e.g. an extra zero) out of budgets. */
const MAX_BUDGET_RUPEES = 500_000;

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s), "Invalid date")
  .refine((s) => {
    const today = new Date().toISOString().slice(0, 10);
    const limit = new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    return s >= today && s <= limit;
  }, "Move-in date must be between today and one year from now");

const fields = {
  fullName: trimmed(100),
  profileImage: z.url({ protocol: /^https$/, error: "Must be an https URL" }).max(500),
  age: z.number().int("Must be a whole number").min(18, "You must be at least 18").max(99),
  gender: z.enum(GENDERS),
  occupation: trimmed(100),
  companyName: trimmed(120),
  bio: z.string().trim().max(500, "Must be at most 500 characters"),
  foodPreference: z.enum(FOOD_PREFERENCES),
  roomRequirement: z.enum(ROOM_REQUIREMENTS),
  moveInDate: isoDate,
  budgetMin: z.number().int("Use whole rupees").min(1000, "Minimum budget is ₹1,000").max(MAX_BUDGET_RUPEES),
  budgetMax: z.number().int("Use whole rupees").min(1000, "Minimum budget is ₹1,000").max(MAX_BUDGET_RUPEES),
  city: z.enum(CITY_SLUGS),
  preferredLocalities: z
    .array(z.string().trim().toLowerCase().min(1).max(40))
    .min(1, "Choose at least one locality")
    .max(10, "Choose at most 10 localities")
    .refine((arr) => new Set(arr).size === arr.length, "Localities must be unique"),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
};

const budgetOrder = (d: { budgetMin?: number | null; budgetMax?: number | null }) =>
  d.budgetMin == null || d.budgetMax == null || d.budgetMin <= d.budgetMax;
const budgetIssue = { message: "budgetMin must be less than or equal to budgetMax", path: ["budgetMin"] };

/** POST /profile — onboarding submit: all core fields required. */
export const createProfileSchema = z
  .strictObject({
    fullName: fields.fullName.optional(),
    profileImage: fields.profileImage.nullable().optional(),
    age: fields.age,
    gender: fields.gender,
    occupation: fields.occupation,
    companyName: fields.companyName.nullable().optional(),
    bio: fields.bio.nullable().optional(),
    foodPreference: fields.foodPreference,
    roomRequirement: fields.roomRequirement,
    moveInDate: fields.moveInDate,
    budgetMin: fields.budgetMin,
    budgetMax: fields.budgetMax,
    city: fields.city,
    preferredLocalities: fields.preferredLocalities,
    latitude: fields.latitude.nullable().optional(),
    longitude: fields.longitude.nullable().optional(),
  })
  .refine(budgetOrder, budgetIssue);

/** PUT /profile/me — partial update. Optional fields may be cleared with null. */
export const updateProfileSchema = z
  .strictObject({
    fullName: fields.fullName.optional(),
    profileImage: fields.profileImage.nullable().optional(),
    age: fields.age.optional(),
    gender: fields.gender.optional(),
    occupation: fields.occupation.optional(),
    companyName: fields.companyName.nullable().optional(),
    bio: fields.bio.nullable().optional(),
    foodPreference: fields.foodPreference.optional(),
    roomRequirement: fields.roomRequirement.optional(),
    moveInDate: fields.moveInDate.optional(),
    budgetMin: fields.budgetMin.optional(),
    budgetMax: fields.budgetMax.optional(),
    city: fields.city.optional(),
    preferredLocalities: fields.preferredLocalities.optional(),
    latitude: fields.latitude.nullable().optional(),
    longitude: fields.longitude.nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: "Provide at least one field to update", path: [] })
  .refine(budgetOrder, budgetIssue);

export type CreateProfileInput = z.infer<typeof createProfileSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
