import { QueryTypes } from "sequelize";

import { env } from "../../config/env.js";
import { canonicalPair, Match, SavedProfile, sequelize, UserLike } from "../../models/index.js";
import { AppError } from "../../utils/app-error.js";
import { buildPagination, offsetOf, type Pagination } from "../../utils/pagination.js";
import { hardConstraintViolations } from "../matching/hard-constraints.js";
import { compatibility, PROFILE_UNAVAILABLE, requireCompleteViewer, resolveAvailableTarget } from "../matching/matching.service.js";
import type { CompatibilityResult, MatchSubject } from "../matching/matching.types.js";
import { serializeProfileCard, type ProfileCardDto } from "../matching/profile-card.serializer.js";
import { isBlockedEitherWay, isComplete, loadSubjects, prefilterCandidateIds } from "../matching/subjects.repository.js";
import { ensureConversationForMatch } from "../chat/chat.service.js";
import { createNotification } from "../notifications/notifications.service.js";
import type { DiscoveryActionInput, DiscoveryQuery } from "./discovery.validator.js";

/* ------------------------------------------------------------------ */
/* GET /discovery                                                      */
/* ------------------------------------------------------------------ */

interface Scored {
  subject: MatchSubject;
  result: CompatibilityResult;
}

const byPublicId = (a: Scored, b: Scored) => a.subject.publicId.localeCompare(b.subject.publicId);

const SORTERS: Record<DiscoveryQuery["sortBy"], (a: Scored, b: Scored) => number> = {
  compatibility: (a, b) => b.result.compatibilityScore - a.result.compatibilityScore || byPublicId(a, b),
  newest: (a, b) => b.subject.createdAt.getTime() - a.subject.createdAt.getTime() || byPublicId(a, b),
  moveInDate: (a, b) => {
    const da = a.subject.profile.moveInDate ?? "9999-12-31";
    const db = b.subject.profile.moveInDate ?? "9999-12-31";
    return da.localeCompare(db) || b.result.compatibilityScore - a.result.compatibilityScore || byPublicId(a, b);
  },
};

export async function discover(
  userId: number,
  q: DiscoveryQuery,
): Promise<{ profiles: ProfileCardDto[]; pagination: Pagination }> {
  const viewer = await requireCompleteViewer(userId);

  // Location is mandatory: asking for a different city than your own yields nobody.
  if (q.city && q.city !== viewer.city) {
    return { profiles: [], pagination: buildPagination(q.page, q.limit, 0) };
  }

  const ids = await prefilterCandidateIds(viewer, {
    locality: q.locality,
    minBudget: q.minBudget,
    maxBudget: q.maxBudget,
    sleepTime: q.sleepTime,
    smokingHabit: q.smokingHabit,
    drinkingHabit: q.drinkingHabit,
    workMode: q.workMode,
    petPreference: q.petPreference,
    limit: env.DISCOVERY_CANDIDATE_POOL,
  });
  const subjects = await loadSubjects(ids);

  const scored: Scored[] = [];
  for (const id of ids) {
    const subject = subjects.get(id);
    if (!subject || !isComplete(subject)) continue;
    // Hard constraints (mandatory filters + every non-negotiable), both directions, on fresh data.
    if (hardConstraintViolations(viewer, subject).length) continue;
    const result = compatibility(viewer, subject);
    if (q.minCompatibility !== undefined && result.compatibilityScore < q.minCompatibility) continue;
    if (q.maxCompatibility !== undefined && result.compatibilityScore > q.maxCompatibility) continue;
    scored.push({ subject, result });
  }

  scored.sort(SORTERS[q.sortBy]);
  const start = offsetOf(q.page, q.limit);
  const page = scored.slice(start, start + q.limit);

  return {
    profiles: page.map(({ subject, result }) => serializeProfileCard(subject, { compatibility: result })),
    pagination: buildPagination(q.page, q.limit, scored.length),
  };
}

/* ------------------------------------------------------------------ */
/* GET /discovery/profiles/:userId                                     */
/* ------------------------------------------------------------------ */

export async function viewProfile(userId: number, publicId: string) {
  const viewer = await requireCompleteViewer(userId);
  const target = await resolveAvailableTarget(viewer, publicId);

  // One row per pair: repeat views never inflate the count.
  await sequelize.query(
    `INSERT INTO user_profile_views (viewer_user_id, viewed_user_id)
     VALUES (:viewer, :viewed)
     ON DUPLICATE KEY UPDATE view_count = view_count + 1, last_viewed_at = CURRENT_TIMESTAMP`,
    { replacements: { viewer: viewer.userId, viewed: target.userId } },
  );

  const [one, two] = canonicalPair(viewer.userId, target.userId);
  const [like, saved, match] = await Promise.all([
    UserLike.findOne({ where: { fromUserId: viewer.userId, toUserId: target.userId } }),
    SavedProfile.count({ where: { userId: viewer.userId, savedUserId: target.userId } }),
    Match.findOne({ where: { userOneId: one, userTwoId: two, status: "active" } }),
  ]);

  return {
    profile: serializeProfileCard(target, { compatibility: compatibility(viewer, target) }),
    myAction: like ? (like.action.toUpperCase() as "LIKE" | "PASS") : null,
    isSaved: saved > 0,
    matchId: match ? match.publicId : null,
  };
}

/* ------------------------------------------------------------------ */
/* POST /discovery/action                                              */
/* ------------------------------------------------------------------ */

export interface ActionResult {
  action: "LIKE" | "PASS";
  isMatch: boolean;
  match: { matchId: string; conversationId: string; compatibilityScore: number; matchedAt: string } | null;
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
export async function act(userId: number, input: DiscoveryActionInput): Promise<ActionResult> {
  const viewer = await requireCompleteViewer(userId);
  const target = await resolveAvailableTarget(viewer, input.targetUserId);
  const action = input.action === "LIKE" ? "like" : "pass";
  const [one, two] = canonicalPair(viewer.userId, target.userId);
  // Computed from the same fresh rows as the availability check; never taken from the client.
  const score = compatibility(viewer, target).compatibilityScore;

  const txResult = await sequelize.transaction(async (transaction) => {
    await sequelize.query("SELECT id FROM users WHERE id IN (:ids) ORDER BY id FOR UPDATE", {
      replacements: { ids: [one, two] },
      type: QueryTypes.SELECT,
      transaction,
    });

    // A block may have landed between the availability check and the lock.
    if (await isBlockedEitherWay(viewer.userId, target.userId, transaction)) {
      throw AppError.notFound(PROFILE_UNAVAILABLE);
    }
    const existingMatch = await Match.findOne({ where: { userOneId: one, userTwoId: two }, transaction });
    if (existingMatch) {
      throw AppError.conflict("You have already matched with this person", "ALREADY_MATCHED");
    }

    const existing = await UserLike.findOne({
      where: { fromUserId: viewer.userId, toUserId: target.userId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!existing) {
      await UserLike.create({ fromUserId: viewer.userId, toUserId: target.userId, action }, { transaction });
    } else if (existing.action !== action) {
      await existing.update({ action }, { transaction });
    }

    if (action === "like") {
      const reciprocal = await UserLike.findOne({
        where: { fromUserId: target.userId, toUserId: viewer.userId, action: "like" },
        transaction,
      });
      if (reciprocal) {
        const match = await Match.create(
          { userOneId: one, userTwoId: two, compatibilityScoreAtMatch: score },
          { transaction },
        );
        await match.reload({ transaction }); // return the stored (second-precision) timestamps
        const conversation = await ensureConversationForMatch(match, transaction);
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
      createNotification({
        userId: viewer.userId,
        recipientPublicId: viewer.publicId,
        type: "NEW_MATCH",
        title: "It's a Match!",
        body: `You and ${targetFirst} matched (${score}% compatible). Say hello!`,
        referenceId: txResult.match.matchId,
      }),
      createNotification({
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
export async function stats(userId: number) {
  const [row] = await sequelize.query<{
    likes: number;
    matches: number;
    viewed: number;
    saved: number;
  }>(
    `SELECT
       (SELECT COUNT(*) FROM user_likes ul
          JOIN users u ON u.id = ul.from_user_id AND u.deleted_at IS NULL AND u.account_status = 'active'
         WHERE ul.to_user_id = :me AND ul.action = 'like'
           AND NOT EXISTS (SELECT 1 FROM user_blocks b
                            WHERE (b.blocker_user_id = :me AND b.blocked_user_id = u.id)
                               OR (b.blocker_user_id = u.id AND b.blocked_user_id = :me))) AS likes,
       (SELECT COUNT(*) FROM matches m
         WHERE (m.user_one_id = :me OR m.user_two_id = :me) AND m.status = 'active') AS matches,
       (SELECT COUNT(*) FROM user_profile_views v WHERE v.viewer_user_id = :me) AS viewed,
       (${SAVED_VISIBLE_COUNT_SQL}) AS saved`,
    { replacements: { me: userId }, type: QueryTypes.SELECT },
  );
  return {
    totalLikesReceived: Number(row?.likes ?? 0),
    totalMatches: Number(row?.matches ?? 0),
    totalProfilesViewed: Number(row?.viewed ?? 0),
    totalSavedProfiles: Number(row?.saved ?? 0),
  };
}

/** Saved profiles that are still visible (active, complete, not blocked either way). */
export const SAVED_VISIBLE_FROM_SQL = `
  FROM user_saved_profiles s
  JOIN users u          ON u.id = s.saved_user_id AND u.deleted_at IS NULL AND u.account_status = 'active'
  JOIN user_profiles p  ON p.user_id = u.id AND p.profile_completion_percentage = 100
 WHERE s.user_id = :me
   AND NOT EXISTS (SELECT 1 FROM user_blocks b
                    WHERE (b.blocker_user_id = :me AND b.blocked_user_id = u.id)
                       OR (b.blocker_user_id = u.id AND b.blocked_user_id = :me))`;

const SAVED_VISIBLE_COUNT_SQL = `SELECT COUNT(*) ${SAVED_VISIBLE_FROM_SQL}`;
