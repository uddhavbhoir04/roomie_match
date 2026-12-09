"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isComplete = void 0;
exports.loadSubjects = loadSubjects;
exports.loadSubject = loadSubject;
exports.findActiveUserId = findActiveUserId;
exports.isBlockedEitherWay = isBlockedEitherWay;
exports.prefilterCandidateIds = prefilterCandidateIds;
/**
 * Loads MatchSubjects from the database and runs the discovery SQL prefilter.
 * Always reads fresh rows (no cache), so hard constraints are never evaluated on stale data.
 */
const sequelize_1 = require("sequelize");
const index_js_1 = require("../../models/index.js");
const lifestyle_serializer_js_1 = require("../lifestyle/lifestyle.serializer.js");
/** Loads subjects for ACTIVE, non-deleted users only. Missing/inactive ids are simply absent. */
async function loadSubjects(ids, transaction) {
    const unique = [...new Set(ids)];
    const result = new Map();
    if (!unique.length)
        return result;
    const users = await index_js_1.User.findAll({
        where: { id: { [sequelize_1.Op.in]: unique }, accountStatus: "active" },
        attributes: ["id", "publicId", "fullName", "createdAt"],
        transaction,
    });
    const userIds = users.map((u) => u.id);
    if (!userIds.length)
        return result;
    const where = { userId: { [sequelize_1.Op.in]: userIds } };
    const [profiles, locations, lifestyles, preferences] = await Promise.all([
        index_js_1.UserProfile.findAll({ where, transaction }),
        index_js_1.UserLocation.findAll({ where, transaction }),
        index_js_1.LifestyleProfile.findAll({ where, transaction }),
        index_js_1.LifestylePreference.findAll({ where, transaction }),
    ]);
    const byUser = (rows) => new Map(rows.map((r) => [Number(r.userId), r]));
    const profileOf = byUser(profiles);
    const locationOf = byUser(locations);
    const lifestyleOf = byUser(lifestyles);
    for (const user of users) {
        const id = Number(user.id);
        const p = profileOf.get(id);
        const loc = locationOf.get(id);
        const l = lifestyleOf.get(id);
        const prefs = {};
        for (const pref of preferences) {
            if (Number(pref.userId) !== id)
                continue;
            prefs[pref.preferenceKey] = {
                value: pref.preferenceValue,
                importance: pref.importanceLevel,
                nonNegotiable: Boolean(pref.isNonNegotiable),
            };
        }
        result.set(id, {
            userId: id,
            publicId: user.publicId,
            fullName: user.fullName,
            createdAt: user.createdAt,
            profile: {
                profileImage: p?.profileImage ?? null,
                age: p?.age ?? null,
                gender: p?.gender ?? null,
                occupation: p?.occupation ?? null,
                companyName: p?.companyName ?? null,
                bio: p?.bio ?? null,
                foodPreference: p?.foodPreference ?? null,
                roomRequirement: p?.roomRequirement ?? null,
                moveInDate: p?.moveInDate ?? null,
                budgetMin: p?.budgetMin ?? null,
                budgetMax: p?.budgetMax ?? null,
                completion: p?.profileCompletionPercentage ?? 0,
            },
            city: loc?.city ?? null,
            localities: loc?.preferredLocalities ?? [],
            coordinates: loc?.latitude != null && loc?.longitude != null
                ? { latitude: Number(loc.latitude), longitude: Number(loc.longitude) }
                : null,
            lifestyle: l
                ? {
                    sleepTime: (0, lifestyle_serializer_js_1.toHHmm)(l.sleepTime),
                    wakeUpTime: (0, lifestyle_serializer_js_1.toHHmm)(l.wakeupTime),
                    cleaningFrequency: l.cleaningFrequency ?? null,
                    smokingHabit: l.smokingHabit ?? null,
                    drinkingHabit: l.drinkingHabit ?? null,
                    workMode: l.workMode ?? null,
                    guestFrequency: l.guestFrequency ?? null,
                    partyFrequency: l.partyFrequency ?? null,
                    noisePreference: l.noisePreference ?? null,
                    petPreference: l.petPreference ?? null,
                    privacyPreference: l.privacyPreference ?? null,
                    temperaturePreference: l.temperaturePreference ?? null,
                    hobbies: l.hobbies ?? [],
                }
                : null,
            preferences: prefs,
        });
    }
    return result;
}
async function loadSubject(id, transaction) {
    return (await loadSubjects([id], transaction)).get(id) ?? null;
}
/** Internal id for a public id (active, non-deleted users only). */
async function findActiveUserId(publicId) {
    const user = await index_js_1.User.findOne({ where: { publicId, accountStatus: "active" }, attributes: ["id"] });
    return user ? Number(user.id) : null;
}
const isComplete = (s) => s.profile.completion >= 100;
exports.isComplete = isComplete;
async function isBlockedEitherWay(a, b, transaction) {
    const count = await index_js_1.UserBlock.count({
        where: {
            [sequelize_1.Op.or]: [
                { blockerUserId: a, blockedUserId: b },
                { blockerUserId: b, blockedUserId: a },
            ],
        },
        transaction,
    });
    return count > 0;
}
const SLEEP_BUCKETS = {
    early: "lp.sleep_time >= '20:00:00' AND lp.sleep_time < '23:00:00'",
    regular: "(lp.sleep_time >= '23:00:00' OR lp.sleep_time < '01:00:00')",
    late: "lp.sleep_time >= '01:00:00' AND lp.sleep_time < '05:00:00'",
};
/**
 * Candidate ids for `viewer`: the mandatory filters that SQL can apply cheaply.
 * Active, not deleted, complete, same city, shared locality, overlapping budget,
 * not yet liked/passed by the viewer, no block in either direction, no existing match.
 * Non-negotiables and scoring are applied afterwards in code, in both directions.
 */
async function prefilterCandidateIds(viewer, opts) {
    if (!viewer.city || !viewer.localities.length || viewer.profile.budgetMin == null || viewer.profile.budgetMax == null) {
        return [];
    }
    const where = [];
    const replacements = {
        me: viewer.userId,
        city: viewer.city,
        localities: JSON.stringify(viewer.localities),
        myMin: viewer.profile.budgetMin,
        myMax: viewer.profile.budgetMax,
        limit: opts.limit,
    };
    if (opts.locality) {
        where.push("JSON_CONTAINS(l.preferred_localities, JSON_QUOTE(:locality))");
        replacements.locality = opts.locality;
    }
    if (opts.minBudget !== undefined) {
        where.push("p.budget_max >= :fMin");
        replacements.fMin = opts.minBudget;
    }
    if (opts.maxBudget !== undefined) {
        where.push("p.budget_min <= :fMax");
        replacements.fMax = opts.maxBudget;
    }
    if (opts.sleepTime)
        where.push(SLEEP_BUCKETS[opts.sleepTime]);
    const lists = [
        ["smokingHabit", "lp.smoking_habit"],
        ["drinkingHabit", "lp.drinking_habit"],
        ["workMode", "lp.work_mode"],
        ["petPreference", "lp.pet_preference"],
    ];
    for (const [opt, column] of lists) {
        const values = opts[opt];
        if (values?.length) {
            where.push(`${column} IN (:${opt})`);
            replacements[opt] = values;
        }
    }
    const rows = await index_js_1.sequelize.query(`SELECT u.id
       FROM users u
       JOIN user_profiles p       ON p.user_id = u.id
       JOIN user_locations l      ON l.user_id = u.id
       JOIN lifestyle_profiles lp ON lp.user_id = u.id
      WHERE u.id <> :me
        AND u.deleted_at IS NULL
        AND u.account_status = 'active'
        AND p.profile_completion_percentage = 100
        AND l.city = :city
        AND JSON_OVERLAPS(l.preferred_localities, CAST(:localities AS JSON))
        AND p.budget_min <= :myMax
        AND p.budget_max >= :myMin
        AND NOT EXISTS (SELECT 1 FROM user_likes ul WHERE ul.from_user_id = :me AND ul.to_user_id = u.id)
        AND NOT EXISTS (
              SELECT 1 FROM user_blocks b
               WHERE (b.blocker_user_id = :me AND b.blocked_user_id = u.id)
                  OR (b.blocker_user_id = u.id AND b.blocked_user_id = :me))
        AND NOT EXISTS (
              SELECT 1 FROM matches m
               WHERE m.user_one_id = LEAST(:me, u.id) AND m.user_two_id = GREATEST(:me, u.id))
        ${where.map((w) => `AND ${w}`).join("\n        ")}
      ORDER BY u.id DESC
      LIMIT :limit`, { replacements, type: sequelize_1.QueryTypes.SELECT });
    return rows.map((r) => Number(r.id));
}
