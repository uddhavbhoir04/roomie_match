"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.discoveryActionSchema = exports.discoveryQuerySchema = void 0;
const zod_1 = require("zod");
const lifestyle_js_1 = require("../../constants/lifestyle.js");
const locations_js_1 = require("../../config/locations.js");
const matching_validators_js_1 = require("../matching/matching.validators.js");
const pagination_js_1 = require("../../utils/pagination.js");
/** "smoking=never,outside_only" or repeated params → deduplicated enum list. */
const enumList = (values) => zod_1.z
    .union([zod_1.z.string(), zod_1.z.array(zod_1.z.string())])
    .transform((v) => (Array.isArray(v) ? v : [v]).flatMap((s) => s.split(",")).map((s) => s.trim()).filter(Boolean))
    .pipe(zod_1.z.array(zod_1.z.enum(values)).max(values.length))
    .transform((arr) => [...new Set(arr)]);
/** Accepts a slug or a label, any case: "Mumbai", "mumbai". */
const city = zod_1.z
    .string()
    .trim()
    .transform((v, ctx) => {
    const norm = v.toLowerCase().replace(/\s+/g, "-");
    const slug = locations_js_1.CITY_SLUGS.find((s) => s === norm || locations_js_1.SUPPORTED_LOCATIONS[s].label.toLowerCase() === v.toLowerCase());
    if (!slug) {
        ctx.addIssue({ code: "custom", message: `Unsupported city. Supported: ${locations_js_1.CITY_SLUGS.join(", ")}` });
        return zod_1.z.NEVER;
    }
    return slug;
});
const budget = zod_1.z.coerce.number().int().min(0).max(1_000_000);
const percent = zod_1.z.coerce.number().int().min(0).max(100);
exports.discoveryQuerySchema = zod_1.z
    .object({
    ...pagination_js_1.paginationQuery,
    city: city.optional(),
    locality: zod_1.z.string().trim().toLowerCase().max(60).optional(),
    minBudget: budget.optional(),
    maxBudget: budget.optional(),
    minCompatibility: percent.optional(),
    maxCompatibility: percent.optional(),
    sleepTime: zod_1.z.enum(["early", "regular", "late"]).optional(),
    smokingHabit: enumList(lifestyle_js_1.SMOKING_HABITS).optional(),
    drinkingHabit: enumList(lifestyle_js_1.DRINKING_HABITS).optional(),
    workMode: enumList(lifestyle_js_1.WORK_MODES).optional(),
    petPreference: enumList(lifestyle_js_1.PET_PREFERENCES).optional(),
    sortBy: zod_1.z.enum(["compatibility", "newest", "moveInDate"]).default("compatibility"),
})
    .refine((q) => q.minBudget === undefined || q.maxBudget === undefined || q.minBudget <= q.maxBudget, {
    message: "minBudget must be less than or equal to maxBudget",
    path: ["minBudget"],
})
    .refine((q) => q.minCompatibility === undefined || q.maxCompatibility === undefined || q.minCompatibility <= q.maxCompatibility, { message: "minCompatibility must be less than or equal to maxCompatibility", path: ["minCompatibility"] });
/** Body of POST /discovery/action. Anything else (e.g. a client-sent score) is rejected. */
exports.discoveryActionSchema = zod_1.z.strictObject({
    targetUserId: matching_validators_js_1.publicUserId,
    action: zod_1.z
        .string()
        .transform((v) => v.toUpperCase())
        .pipe(zod_1.z.enum(["LIKE", "PASS"], "action must be LIKE or PASS")),
});
