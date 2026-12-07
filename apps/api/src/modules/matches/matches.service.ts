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
import { Op, QueryTypes } from "sequelize";

import { Conversation, Match, sequelize } from "../../models/index.js";
import { AppError } from "../../utils/app-error.js";
import { buildPagination, offsetOf } from "../../utils/pagination.js";
import { ensureConversationForMatch } from "../chat/chat.service.js";
import { compatibility } from "../matching/matching.service.js";
import { serializeProfileCard } from "../matching/profile-card.serializer.js";
import { loadSubject, loadSubjects } from "../matching/subjects.repository.js";
import type { ListMatchesQuery } from "./matches.validator.js";

const otherUserId = (m: Match, me: number) => Number(Number(m.userOneId) === me ? m.userTwoId : m.userOneId);

function summary(m: Match, me: number, conversationId?: string | null) {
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

export async function listMatches(userId: number, q: ListMatchesQuery) {
  const replacements = {
    me: userId,
    statuses: q.status === "all" ? ["active", "unmatched"] : ["active"],
    limit: q.limit,
    offset: offsetOf(q.page, q.limit),
  };
  const [countRow] = await sequelize.query<{ total: number }>(`SELECT COUNT(*) AS total ${VISIBLE_SQL}`, {
    replacements,
    type: QueryTypes.SELECT,
  });
  const idRows = await sequelize.query<{ id: number }>(
    `SELECT m.id ${VISIBLE_SQL} ORDER BY m.matched_at DESC, m.id DESC LIMIT :limit OFFSET :offset`,
    { replacements, type: QueryTypes.SELECT },
  );
  const ids = idRows.map((r) => Number(r.id));
  const matches = ids.length ? await Match.findAll({ where: { id: { [Op.in]: ids } } }) : [];
  const byId = new Map(matches.map((m) => [Number(m.id), m]));
  const subjects = await loadSubjects(matches.map((m) => otherUserId(m, userId)));
  const convs = ids.length
    ? await Conversation.findAll({ where: { matchId: { [Op.in]: ids } }, attributes: ["matchId", "publicId"] })
    : [];
  const convByMatchId = new Map(convs.map((c) => [Number(c.matchId), c.publicId]));

  const items = ids.flatMap((id) => {
    const m = byId.get(id);
    const other = m ? subjects.get(otherUserId(m, userId)) : undefined;
    if (!m || !other) return [];
    return [{ ...summary(m, userId, convByMatchId.get(id) ?? null), user: serializeProfileCard(other, { matched: true }) }];
  });

  return { matches: items, pagination: buildPagination(q.page, q.limit, Number(countRow?.total ?? 0)) };
}

/** A match the user takes part in, not blocked, with an active counterpart — or 404. */
async function findOwnMatch(userId: number, matchId: string) {
  const match = await Match.findOne({
    where: {
      publicId: matchId,
      status: { [Op.ne]: "blocked" },
      [Op.or]: [{ userOneId: userId }, { userTwoId: userId }],
    },
  });
  if (!match) throw AppError.notFound("Match not found");
  return match;
}

export async function getMatch(userId: number, matchId: string) {
  const match = await findOwnMatch(userId, matchId);
  const [me, other, conv] = await Promise.all([
    loadSubject(userId),
    loadSubject(otherUserId(match, userId)),
    ensureConversationForMatch(match),
  ]);
  if (!me || !other) throw AppError.notFound("Match not found");
  return {
    match: {
      ...summary(match, userId, conv.publicId),
      // Live breakdown from current answers; the snapshot above is what the score was when you matched.
      compatibility: compatibility(me, other),
      user: serializeProfileCard(other, { matched: true }),
    },
  };
}

export async function unmatch(userId: number, matchId: string) {
  return sequelize.transaction(async (transaction) => {
    const match = await Match.findOne({
      where: {
        publicId: matchId,
        status: { [Op.ne]: "blocked" },
        [Op.or]: [{ userOneId: userId }, { userTwoId: userId }],
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!match) throw AppError.notFound("Match not found");
    if (match.status === "active") {
      await match.update({ status: "unmatched", endedAt: new Date(), endedByUserId: userId }, { transaction });
      await match.reload({ transaction });
    }
    return { match: summary(match, userId) };
  });
}
