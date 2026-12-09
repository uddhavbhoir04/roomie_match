"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SAVED_VISIBLE_FROM_SQL = void 0;
exports.discover = discover;
exports.viewProfile = viewProfile;
exports.act = act;
exports.stats = stats;
const sequelize_1 = require("sequelize");
const env_js_1 = require("../../config/env.js");
const index_js_1 = require("../../models/index.js");
const app_error_js_1 = require("../../utils/app-error.js");
const pagination_js_1 = require("../../utils/pagination.js");
const hard_constraints_js_1 = require("../matching/hard-constraints.js");
const matching_service_js_1 = require("../matching/matching.service.js");
const profile_card_serializer_js_1 = require("../matching/profile-card.serializer.js");
const subjects_repository_js_1 = require("../matching/subjects.repository.js");
const chat_service_js_1 = require("../chat/chat.service.js");
const notifications_service_js_1 = require("../notifications/notifications.service.js");
const byPublicId = (a, b) => a.subject.publicId.localeCompare(b.subject.publicId);
const SORTERS = {
    compatibility: (a, b) => b.result.compatibilityScore - a.result.compatibilityScore || byPublicId(a, b),
    newest: (a, b) => b.subject.createdAt.getTime() - a.subject.createdAt.getTime() || byPublicId(a, b),
    moveInDate: (a, b) => {
        const da = a.subject.profile.moveInDate ?? "9999-12-31";
        const db = b.subject.profile.moveInDate ?? "9999-12-31";
        return da.localeCompare(db) || b.result.compatibilityScore - a.result.compatibilityScore || byPublicId(a, b);
    },
};
async function discover(userId, q) {
    const viewer = await (0, matching_service_js_1.requireCompleteViewer)(userId);
    // Location is mandatory: asking for a different city than your own yields nobody.
    if (q.city && q.city !== viewer.city) {
        return { profiles: [], pagination: (0, pagination_js_1.buildPagination)(q.page, q.limit, 0) };
    }
    const ids = await (0, subjects_repository_js_1.prefilterCandidateIds)(viewer, {
        locality: q.locality,
        minBudget: q.minBudget,
        maxBudget: q.maxBudget,
        sleepTime: q.sleepTime,
        smokingHabit: q.smokingHabit,
        drinkingHabit: q.drinkingHabit,
        workMode: q.workMode,
        petPreference: q.petPreference,
        limit: env_js_1.env.DISCOVERY_CANDIDATE_POOL,
    });
    const subjects = await (0, subjects_repository_js_1.loadSubjects)(ids);
    const scored = [];
    for (const id of ids) {
        const subject = subjects.get(id);
        if (!subject || !(0, subjects_repository_js_1.isComplete)(subject))
            continue;
        // Hard constraints (mandatory filters + every non-negotiable), both directions, on fresh data.
        if ((0, hard_constraints_js_1.hardConstraintViolations)(viewer, subject).length)
            continue;
        const result = (0, matching_service_js_1.compatibility)(viewer, subject);
        if (q.minCompatibility !== undefined && result.compatibilityScore < q.minCompatibility)
            continue;
        if (q.maxCompatibility !== undefined && result.compatibilityScore > q.maxCompatibility)
            continue;
        scored.push({ subject, result });
    }
    scored.sort(SORTERS[q.sortBy]);
    const start = (0, pagination_js_1.offsetOf)(q.page, q.limit);
    const page = scored.slice(start, start + q.limit);
    return {
        profiles: page.map(({ subject, result }) => (0, profile_card_serializer_js_1.serializeProfileCard)(subject, { compatibility: result })),
        pagination: (0, pagination_js_1.buildPagination)(q.page, q.limit, scored.length),
    };
}
/* ------------------------------------------------------------------ */
/* GET /discovery/profiles/:userId                                     */
/* ------------------------------------------------------------------ */
async function viewProfile(userId, publicId) {
    const viewer = await (0, matching_service_js_1.requireCompleteViewer)(userId);
    const target = await (0, matching_service_js_1.resolveAvailableTarget)(viewer, publicId);
    // One row per pair: repeat views never inflate the count.
    await index_js_1.sequelize.query(`INSERT INTO user_profile_views (viewer_user_id, viewed_user_id)
     VALUES (:viewer, :viewed)
     ON DUPLICATE KEY UPDATE view_count = view_count + 1, last_viewed_at = CURRENT_TIMESTAMP`, { replacements: { viewer: viewer.userId, viewed: target.userId } });
    const [one, two] = (0, index_js_1.canonicalPair)(viewer.userId, target.userId);
    const [like, saved, match] = await Promise.all([
        index_js_1.UserLike.findOne({ where: { fromUserId: viewer.userId, toUserId: target.userId } }),
        index_js_1.SavedProfile.count({ where: { userId: viewer.userId, savedUserId: target.userId } }),
        index_js_1.Match.findOne({ where: { userOneId: one, userTwoId: two, status: "active" } }),
    ]);
    return {
        profile: (0, profile_card_serializer_js_1.serializeProfileCard)(target, { compatibility: (0, matching_service_js_1.compatibility)(viewer, target) }),
        myAction: like ? like.action.toUpperCase() : null,
        isSaved: saved > 0,
        matchId: match ? match.publicId : null,
    };
}
/**
 * Records LIKE/PASS and creates a mutual match when both users like each other.
 *
 * Concurrency: both users' rows are locked (SELECT … FOR UPDATE, ascending id) for the
 * whole transaction, so two simultaneous actions on the same pair — in either direction —
 * run one after the other. The second one therefore always sees the first one's like,
 * and the unique key on matches(user_one_id, user_two_id) is a final backstop.
 *
 * Rules: repeating the same action is idempotent; PASS → LIKE and LIKE → PASS are allowed
 * until the pair has matched; once a match exists (any status) actions return 409.
 */
async function act(userId, input) {
    const viewer = await (0, matching_service_js_1.requireCompleteViewer)(userId);
    const target = await (0, matching_service_js_1.resolveAvailableTarget)(viewer, input.targetUserId);
    const action = input.action === "LIKE" ? "like" : "pass";
    const [one, two] = (0, index_js_1.canonicalPair)(viewer.userId, target.userId);
    // Computed from the same fresh rows as the availability check; never taken from the client.
    const score = (0, matching_service_js_1.compatibility)(viewer, target).compatibilityScore;
    const txResult = await index_js_1.sequelize.transaction(async (transaction) => {
        await index_js_1.sequelize.query("SELECT id FROM users WHERE id IN (:ids) ORDER BY id FOR UPDATE", {
            replacements: { ids: [one, two] },
            type: sequelize_1.QueryTypes.SELECT,
            transaction,
        });
        // A block may have landed between the availability check and the lock.
        if (await (0, subjects_repository_js_1.isBlockedEitherWay)(viewer.userId, target.userId, transaction)) {
            throw app_error_js_1.AppError.notFound(matching_service_js_1.PROFILE_UNAVAILABLE);
        }
        const existingMatch = await index_js_1.Match.findOne({ where: { userOneId: one, userTwoId: two }, transaction });
        if (existingMatch) {
            throw app_error_js_1.AppError.conflict("You have already matched with this person", "ALREADY_MATCHED");
        }
        const existing = await index_js_1.UserLike.findOne({
            where: { fromUserId: viewer.userId, toUserId: target.userId },
            transaction,
            lock: transaction.LOCK.UPDATE,
        });
        if (!existing) {
            await index_js_1.UserLike.create({ fromUserId: viewer.userId, toUserId: target.userId, action }, { transaction });
        }
        else if (existing.action !== action) {
            await existing.update({ action }, { transaction });
        }
        if (action === "like") {
            const reciprocal = await index_js_1.UserLike.findOne({
                where: { fromUserId: target.userId, toUserId: viewer.userId, action: "like" },
                transaction,
            });
            if (reciprocal) {
                const match = await index_js_1.Match.create({ userOneId: one, userTwoId: two, compatibilityScoreAtMatch: score }, { transaction });
                await match.reload({ transaction }); // return the stored (second-precision) timestamps
                const conversation = await (0, chat_service_js_1.ensureConversationForMatch)(match, transaction);
                return {
                    action: input.action,
                    isMatch: true,
                    match: {
                        matchId: match.publicId,
                        conversationId: conversation.publicId,
                        compatibilityScore: score,
                        matchedAt: match.matchedAt.toISOString(),
                    },
                };
            }
        }
        return { action: input.action, isMatch: false, match: null };
    });
    if (txResult.isMatch && txResult.match) {
        const viewerFirst = viewer.fullName.trim().split(/\s+/)[0] || "Someone";
        const targetFirst = target.fullName.trim().split(/\s+/)[0] || "Someone";
        await Promise.all([
            (0, notifications_service_js_1.createNotification)({
                userId: viewer.userId,
                recipientPublicId: viewer.publicId,
                type: "NEW_MATCH",
                title: "It's a Match!",
                body: `You and ${targetFirst} matched (${score}% compatible). Say hello!`,
                referenceId: txResult.match.matchId,
            }),
            (0, notifications_service_js_1.createNotification)({
                userId: target.userId,
                recipientPublicId: target.publicId,
                type: "NEW_MATCH",
                title: "It's a Match!",
                body: `You and ${viewerFirst} matched (${score}% compatible). Say hello!`,
                referenceId: txResult.match.matchId,
            }),
        ]);
    }
    return txResult;
}
/* ------------------------------------------------------------------ */
/* GET /discovery/stats                                                */
/* ------------------------------------------------------------------ */
/** Counts about the requesting user only. Other users' activity is never itemised. */
async function stats(userId) {
    const [row] = await index_js_1.sequelize.query(`SELECT
       (SELECT COUNT(*) FROM user_likes ul
          JOIN users u ON u.id = ul.from_user_id AND u.deleted_at IS NULL AND u.account_status = 'active'
         WHERE ul.to_user_id = :me AND ul.action = 'like'
           AND NOT EXISTS (SELECT 1 FROM user_blocks b
                            WHERE (b.blocker_user_id = :me AND b.blocked_user_id = u.id)
                               OR (b.blocker_user_id = u.id AND b.blocked_user_id = :me))) AS likes,
       (SELECT COUNT(*) FROM matches m
         WHERE (m.user_one_id = :me OR m.user_two_id = :me) AND m.status = 'active') AS matches,
       (SELECT COUNT(*) FROM user_profile_views v WHERE v.viewer_user_id = :me) AS viewed,
       (${SAVED_VISIBLE_COUNT_SQL}) AS saved`, { replacements: { me: userId }, type: sequelize_1.QueryTypes.SELECT });
    return {
        totalLikesReceived: Number(row?.likes ?? 0),
        totalMatches: Number(row?.matches ?? 0),
        totalProfilesViewed: Number(row?.viewed ?? 0),
        totalSavedProfiles: Number(row?.saved ?? 0),
    };
}
/** Saved profiles that are still visible (active, complete, not blocked either way). */
exports.SAVED_VISIBLE_FROM_SQL = `
  FROM user_saved_profiles s
  JOIN users u          ON u.id = s.saved_user_id AND u.deleted_at IS NULL AND u.account_status = 'active'
  JOIN user_profiles p  ON p.user_id = u.id AND p.profile_completion_percentage = 100
 WHERE s.user_id = :me
   AND NOT EXISTS (SELECT 1 FROM user_blocks b
                    WHERE (b.blocker_user_id = :me AND b.blocked_user_id = u.id)
                       OR (b.blocker_user_id = u.id AND b.blocked_user_id = :me))`;
const SAVED_VISIBLE_COUNT_SQL = `SELECT COUNT(*) ${exports.SAVED_VISIBLE_FROM_SQL}`;
