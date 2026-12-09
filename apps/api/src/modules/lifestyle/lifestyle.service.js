"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLifestyle = getLifestyle;
exports.upsertLifestyle = upsertLifestyle;
exports.updateLifestyle = updateLifestyle;
exports.getPreferences = getPreferences;
exports.savePreferences = savePreferences;
const index_js_1 = require("../../models/index.js");
const app_error_js_1 = require("../../utils/app-error.js");
const completion_service_js_1 = require("../profile/completion.service.js");
const lifestyle_serializer_js_1 = require("./lifestyle.serializer.js");
/** API (camelCase, "HH:mm") → model attributes. Only fields present in the input are included. */
function toModelPatch(input) {
    const { sleepTime, wakeUpTime, ...rest } = input;
    return {
        ...rest,
        ...(sleepTime !== undefined ? { sleepTime: (0, lifestyle_serializer_js_1.toSqlTime)(sleepTime) } : {}),
        ...(wakeUpTime !== undefined ? { wakeupTime: (0, lifestyle_serializer_js_1.toSqlTime)(wakeUpTime) } : {}),
    };
}
async function getLifestyle(userId) {
    const lifestyle = await index_js_1.LifestyleProfile.findOne({ where: { userId } });
    if (!lifestyle)
        throw app_error_js_1.AppError.notFound("Lifestyle profile not found. Create it with POST /api/v1/lifestyle");
    return (0, lifestyle_serializer_js_1.serializeLifestyle)(lifestyle);
}
/** POST — creates the lifestyle profile, or replaces all answers if it already exists. */
async function upsertLifestyle(userId, input) {
    return index_js_1.sequelize.transaction(async (transaction) => {
        const patch = {
            temperaturePreference: null,
            hobbies: null,
            ...toModelPatch(input),
        };
        const existing = await index_js_1.LifestyleProfile.findOne({ where: { userId }, transaction, lock: transaction.LOCK.UPDATE });
        const lifestyle = existing
            ? await existing.update(patch, { transaction })
            : await index_js_1.LifestyleProfile.create({ userId, ...patch }, { transaction });
        await (0, completion_service_js_1.refreshCompletion)(userId, transaction);
        return { lifestyle: (0, lifestyle_serializer_js_1.serializeLifestyle)(lifestyle), created: !existing };
    });
}
/** PUT — partial update of an existing lifestyle profile. */
async function updateLifestyle(userId, input) {
    return index_js_1.sequelize.transaction(async (transaction) => {
        const lifestyle = await index_js_1.LifestyleProfile.findOne({ where: { userId }, transaction, lock: transaction.LOCK.UPDATE });
        if (!lifestyle)
            throw app_error_js_1.AppError.notFound("Lifestyle profile not found. Create it with POST /api/v1/lifestyle");
        await lifestyle.update(toModelPatch(input), { transaction });
        await (0, completion_service_js_1.refreshCompletion)(userId, transaction);
        return (0, lifestyle_serializer_js_1.serializeLifestyle)(lifestyle);
    });
}
/** Ordered by ENUM definition order (MySQL sorts ENUMs by index), i.e. questionnaire order. */
async function getPreferences(userId) {
    const rows = await index_js_1.LifestylePreference.findAll({ where: { userId }, order: [["preferenceKey", "ASC"]] });
    return rows.map(lifestyle_serializer_js_1.serializePreference);
}
/** Upserts each provided preference by key. Keys not in the request are left unchanged. */
async function savePreferences(userId, input) {
    await index_js_1.sequelize.transaction(async (transaction) => {
        for (const p of input.preferences) {
            const values = {
                preferenceValue: p.preferenceValue,
                importanceLevel: p.importanceLevel,
                isNonNegotiable: p.isNonNegotiable,
            };
            const existing = await index_js_1.LifestylePreference.findOne({
                where: { userId, preferenceKey: p.preferenceKey },
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (existing)
                await existing.update(values, { transaction });
            else
                await index_js_1.LifestylePreference.create({ userId, preferenceKey: p.preferenceKey, ...values }, { transaction });
        }
        await (0, completion_service_js_1.refreshCompletion)(userId, transaction);
    });
    return getPreferences(userId);
}
