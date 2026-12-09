"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listMatches = listMatches;
exports.getMatch = getMatch;
exports.unmatch = unmatch;
/**
 * Mutual matches.
 *
 * Status strategy (documented in README):
 *  - active     → both users liked each other.
 *  - unmatched  → one user ended it (DELETE /matches/:id). Kept, not deleted, so future
 *                 chat/meeting rows that reference the match survive. The pair can't rematch.
 *  - blocked    → one user blocked the other. Hidden from both users everywhere.
 * Non-participants and blocked matches always get the same 404 (no IDOR, no probing).
 */
const sequelize_1 = require("sequelize");
const index_js_1 = require("../../models/index.js");
const app_error_js_1 = require("../../utils/app-error.js");
const pagination_js_1 = require("../../utils/pagination.js");
const chat_service_js_1 = require("../chat/chat.service.js");
const matching_service_js_1 = require("../matching/matching.service.js");
const profile_card_serializer_js_1 = require("../matching/profile-card.serializer.js");
const subjects_repository_js_1 = require("../matching/subjects.repository.js");
const otherUserId = (m, me) => Number(Number(m.userOneId) === me ? m.userTwoId : m.userOneId);
function summary(m, me, conversationId) {
    return {
        matchId: m.publicId,
        ...(conversationId !== undefined ? { conversationId } : {}),
        status: m.status,
        compatibilityScoreAtMatch: m.compatibilityScoreAtMatch,
        matchedAt: m.matchedAt.toISOString(),
        endedAt: m.endedAt ? m.endedAt.toISOString() : null,
        endedByMe: m.endedByUserId == null ? null : Number(m.endedByUserId) === me,
    };
}
const VISIBLE_SQL = `
  FROM matches m
  JOIN users o ON o.id = IF(m.user_one_id = :me, m.user_two_id, m.user_one_id)
              AND o.deleted_at IS NULL AND o.account_status = 'active'
 WHERE (m.user_one_id = :me OR m.user_two_id = :me)
   AND m.status IN (:statuses)`;
async function listMatches(userId, q) {
    const replacements = {
        me: userId,
        statuses: q.status === "all" ? ["active", "unmatched"] : ["active"],
        limit: q.limit,
        offset: (0, pagination_js_1.offsetOf)(q.page, q.limit),
    };
    const [countRow] = await index_js_1.sequelize.query(`SELECT COUNT(*) AS total ${VISIBLE_SQL}`, {
        replacements,
        type: sequelize_1.QueryTypes.SELECT,
    });
    const idRows = await index_js_1.sequelize.query(`SELECT m.id ${VISIBLE_SQL} ORDER BY m.matched_at DESC, m.id DESC LIMIT :limit OFFSET :offset`, { replacements, type: sequelize_1.QueryTypes.SELECT });
    const ids = idRows.map((r) => Number(r.id));
    const matches = ids.length ? await index_js_1.Match.findAll({ where: { id: { [sequelize_1.Op.in]: ids } } }) : [];
    const byId = new Map(matches.map((m) => [Number(m.id), m]));
    const subjects = await (0, subjects_repository_js_1.loadSubjects)(matches.map((m) => otherUserId(m, userId)));
    const convs = ids.length
        ? await index_js_1.Conversation.findAll({ where: { matchId: { [sequelize_1.Op.in]: ids } }, attributes: ["matchId", "publicId"] })
        : [];
    const convByMatchId = new Map(convs.map((c) => [Number(c.matchId), c.publicId]));
    const items = ids.flatMap((id) => {
        const m = byId.get(id);
        const other = m ? subjects.get(otherUserId(m, userId)) : undefined;
        if (!m || !other)
            return [];
        return [{ ...summary(m, userId, convByMatchId.get(id) ?? null), user: (0, profile_card_serializer_js_1.serializeProfileCard)(other, { matched: true }) }];
    });
    return { matches: items, pagination: (0, pagination_js_1.buildPagination)(q.page, q.limit, Number(countRow?.total ?? 0)) };
}
/** A match the user takes part in, not blocked, with an active counterpart — or 404. */
async function findOwnMatch(userId, matchId) {
    const match = await index_js_1.Match.findOne({
        where: {
            publicId: matchId,
            status: { [sequelize_1.Op.ne]: "blocked" },
            [sequelize_1.Op.or]: [{ userOneId: userId }, { userTwoId: userId }],
        },
    });
    if (!match)
        throw app_error_js_1.AppError.notFound("Match not found");
    return match;
}
async function getMatch(userId, matchId) {
    const match = await findOwnMatch(userId, matchId);
    const [me, other, conv] = await Promise.all([
        (0, subjects_repository_js_1.loadSubject)(userId),
        (0, subjects_repository_js_1.loadSubject)(otherUserId(match, userId)),
        (0, chat_service_js_1.ensureConversationForMatch)(match),
    ]);
    if (!me || !other)
        throw app_error_js_1.AppError.notFound("Match not found");
    return {
        match: {
            ...summary(match, userId, conv.publicId),
            // Live breakdown from current answers; the snapshot above is what the score was when you matched.
            compatibility: (0, matching_service_js_1.compatibility)(me, other),
            user: (0, profile_card_serializer_js_1.serializeProfileCard)(other, { matched: true }),
        },
    };
}
async function unmatch(userId, matchId) {
    return index_js_1.sequelize.transaction(async (transaction) => {
        const match = await index_js_1.Match.findOne({
            where: {
                publicId: matchId,
                status: { [sequelize_1.Op.ne]: "blocked" },
                [sequelize_1.Op.or]: [{ userOneId: userId }, { userTwoId: userId }],
            },
            transaction,
            lock: transaction.LOCK.UPDATE,
        });
        if (!match)
            throw app_error_js_1.AppError.notFound("Match not found");
        if (match.status === "active") {
            await match.update({ status: "unmatched", endedAt: new Date(), endedByUserId: userId }, { transaction });
            await match.reload({ transaction });
        }
        return { match: summary(match, userId) };
    });
}
