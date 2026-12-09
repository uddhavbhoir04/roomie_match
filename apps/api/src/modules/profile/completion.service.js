"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshCompletion = refreshCompletion;
const index_js_1 = require("../../models/index.js");
const lifestyle_serializer_js_1 = require("../lifestyle/lifestyle.serializer.js");
const completion_js_1 = require("./completion.js");
/**
 * Recomputes the user's completion from stored data and persists the percentage.
 * The percentage is only ever written here — clients cannot set it.
 */
async function refreshCompletion(userId, transaction) {
    const [profile, location, lifestyle, preferenceCount] = await Promise.all([
        index_js_1.UserProfile.findOne({ where: { userId }, transaction }),
        index_js_1.UserLocation.findOne({ where: { userId }, transaction }),
        index_js_1.LifestyleProfile.findOne({ where: { userId }, transaction }),
        index_js_1.LifestylePreference.count({ where: { userId }, transaction }),
    ]);
    const result = (0, completion_js_1.calculateCompletion)({
        values: {
            ...(profile?.get({ plain: true }) ?? {}),
            city: location?.city,
            preferredLocalities: location?.preferredLocalities,
            ...(lifestyle ? (0, lifestyle_serializer_js_1.serializeLifestyle)(lifestyle) : {}),
        },
        preferenceCount,
    });
    if (profile && profile.profileCompletionPercentage !== result.completionPercentage) {
        await profile.update({ profileCompletionPercentage: result.completionPercentage }, { transaction });
    }
    else if (!profile) {
        await index_js_1.UserProfile.create({ userId, profileCompletionPercentage: result.completionPercentage }, { transaction });
    }
    return result;
}
