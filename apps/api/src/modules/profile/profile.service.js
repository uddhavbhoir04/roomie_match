"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProfile = getProfile;
exports.getCompletion = getCompletion;
exports.saveProfile = saveProfile;
const locations_js_1 = require("../../config/locations.js");
const index_js_1 = require("../../models/index.js");
const app_error_js_1 = require("../../utils/app-error.js");
const completion_service_js_1 = require("./completion.service.js");
const profile_serializer_js_1 = require("./profile.serializer.js");
const PROFILE_FIELDS = [
    "profileImage",
    "age",
    "gender",
    "occupation",
    "companyName",
    "bio",
    "foodPreference",
    "roomRequirement",
    "moveInDate",
    "budgetMin",
    "budgetMax",
];
async function loadUser(userId) {
    const user = await index_js_1.User.findByPk(userId);
    if (!user)
        throw app_error_js_1.AppError.notFound("User not found");
    return user;
}
async function getProfile(userId) {
    const [user, profile, location] = await Promise.all([
        loadUser(userId),
        index_js_1.UserProfile.findOne({ where: { userId } }),
        index_js_1.UserLocation.findOne({ where: { userId } }),
    ]);
    return (0, profile_serializer_js_1.serializeProfile)(user, profile, location);
}
async function getCompletion(userId) {
    return (0, completion_service_js_1.refreshCompletion)(userId);
}
/**
 * Shared write path for POST (full) and PUT (partial).
 * Ownership is implicit: the userId always comes from the verified access token.
 */
async function saveProfile(userId, input) {
    await index_js_1.sequelize.transaction(async (transaction) => {
        const user = await index_js_1.User.findByPk(userId, { transaction, lock: transaction.LOCK.UPDATE });
        if (!user)
            throw app_error_js_1.AppError.notFound("User not found");
        const [profile] = await index_js_1.UserProfile.findOrCreate({ where: { userId }, defaults: { userId }, transaction });
        const location = await index_js_1.UserLocation.findOne({ where: { userId }, transaction });
        // Budget must stay ordered even when only one side is updated.
        const nextMin = input.budgetMin ?? profile.budgetMin;
        const nextMax = input.budgetMax ?? profile.budgetMax;
        if (nextMin != null && nextMax != null && nextMin > nextMax) {
            throw app_error_js_1.AppError.unprocessable("Validation failed", [
                { field: input.budgetMin !== undefined ? "budgetMin" : "budgetMax", message: "budgetMin must be less than or equal to budgetMax" },
            ]);
        }
        if (input.fullName !== undefined) {
            await user.update({ fullName: input.fullName }, { transaction });
        }
        const profilePatch = Object.fromEntries(PROFILE_FIELDS.filter((field) => input[field] !== undefined).map((field) => [field, input[field]]));
        if (Object.keys(profilePatch).length)
            await profile.update(profilePatch, { transaction });
        await saveLocation(userId, location, input, transaction);
        await (0, completion_service_js_1.refreshCompletion)(userId, transaction);
    });
    return getProfile(userId);
}
async function saveLocation(userId, existing, input, transaction) {
    const touched = ["city", "preferredLocalities", "latitude", "longitude"].some((k) => input[k] !== undefined);
    if (!touched)
        return;
    const city = (input.city ?? existing?.city);
    // Changing city invalidates old localities, so require new ones alongside it.
    const localities = input.preferredLocalities ?? (input.city && input.city !== existing?.city ? undefined : existing?.preferredLocalities);
    const errors = [];
    if (!city)
        errors.push({ field: "city", message: "City is required to save a location" });
    if (!localities?.length) {
        errors.push({ field: "preferredLocalities", message: "Choose at least one locality for this city" });
    }
    if (city && localities) {
        const unknown = localities.filter((l) => !(0, locations_js_1.isSupportedLocality)(city, l));
        if (unknown.length) {
            const supported = Object.keys(locations_js_1.SUPPORTED_LOCATIONS[city].localities).join(", ");
            errors.push({
                field: "preferredLocalities",
                message: `Unsupported locality for ${city}: ${unknown.join(", ")}. Supported: ${supported}`,
            });
        }
    }
    if (errors.length)
        throw app_error_js_1.AppError.unprocessable("Validation failed", errors);
    const patch = {
        city: city,
        preferredLocalities: localities,
        ...(input.latitude !== undefined ? { latitude: input.latitude } : {}),
        ...(input.longitude !== undefined ? { longitude: input.longitude } : {}),
    };
    if (existing)
        await existing.update(patch, { transaction });
    else
        await index_js_1.UserLocation.create({ userId, ...patch }, { transaction });
}
