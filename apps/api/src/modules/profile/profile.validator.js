"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateProfileSchema = exports.createProfileSchema = void 0;
const zod_1 = require("zod");
const locations_js_1 = require("../../config/locations.js");
const lifestyle_js_1 = require("../../constants/lifestyle.js");
const trimmed = (max) => zod_1.z.string().trim().min(1, "Cannot be empty").max(max, `Must be at most ${max} characters`);
/** Upper bound keeps typos (e.g. an extra zero) out of budgets. */
const MAX_BUDGET_RUPEES = 500_000;
const isoDate = zod_1.z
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
    profileImage: zod_1.z.url({ protocol: /^https$/, error: "Must be an https URL" }).max(500),
    age: zod_1.z.number().int("Must be a whole number").min(18, "You must be at least 18").max(99),
    gender: zod_1.z.enum(lifestyle_js_1.GENDERS),
    occupation: trimmed(100),
    companyName: trimmed(120),
    bio: zod_1.z.string().trim().max(500, "Must be at most 500 characters"),
    foodPreference: zod_1.z.enum(lifestyle_js_1.FOOD_PREFERENCES),
    roomRequirement: zod_1.z.enum(lifestyle_js_1.ROOM_REQUIREMENTS),
    moveInDate: isoDate,
    budgetMin: zod_1.z.number().int("Use whole rupees").min(1000, "Minimum budget is ₹1,000").max(MAX_BUDGET_RUPEES),
    budgetMax: zod_1.z.number().int("Use whole rupees").min(1000, "Minimum budget is ₹1,000").max(MAX_BUDGET_RUPEES),
    city: zod_1.z.enum(locations_js_1.CITY_SLUGS),
    preferredLocalities: zod_1.z
        .array(zod_1.z.string().trim().toLowerCase().min(1).max(40))
        .min(1, "Choose at least one locality")
        .max(10, "Choose at most 10 localities")
        .refine((arr) => new Set(arr).size === arr.length, "Localities must be unique"),
    latitude: zod_1.z.number().min(-90).max(90),
    longitude: zod_1.z.number().min(-180).max(180),
};
const budgetOrder = (d) => d.budgetMin == null || d.budgetMax == null || d.budgetMin <= d.budgetMax;
const budgetIssue = { message: "budgetMin must be less than or equal to budgetMax", path: ["budgetMin"] };
/** POST /profile — onboarding submit: all core fields required. */
exports.createProfileSchema = zod_1.z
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
exports.updateProfileSchema = zod_1.z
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
