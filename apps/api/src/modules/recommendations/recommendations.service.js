"use strict";
const { Op } = require("sequelize");
const { env } = require("../../config/env.js");
const {
  RecommendationFeedback,
  User,
  UserLike,
} = require("../../models/index.js");
const { AppError } = require("../../utils/app-error.js");
const { buildPagination, offsetOf } = require("../../utils/pagination.js");
const { hardConstraintViolations } = require("../matching/hard-constraints.js");
const {
  PROFILE_UNAVAILABLE,
  compatibility,
  requireCompleteViewer,
  resolveAvailableTarget,
} = require("../matching/matching.service.js");
const { serializeProfileCard } = require("../matching/profile-card.serializer.js");
const {
  isBlockedEitherWay,
  isComplete,
  loadSubject,
  loadSubjects,
  prefilterCandidateIds,
} = require("../matching/subjects.repository.js");
const { hasFeatureAccess } = require("../membership/membership.service.js");

const FEEDBACK_SCORE_DELTA = {
  RELEVANT: 3,
  INTERESTED: 5,
  NOT_RELEVANT: -15,
  NOT_INTERESTED: -100,
};

async function getRecommendations(userId, q) {
  const viewer = await requireCompleteViewer(userId);

  if (q.city && viewer.city && q.city.toLowerCase() !== viewer.city.toLowerCase()) {
    return { recommendations: [], pagination: buildPagination(q.page, q.limit, 0) };
  }

  const candidateIds = await prefilterCandidateIds(viewer, {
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

  if (!candidateIds.length) {
    return { recommendations: [], pagination: buildPagination(q.page, q.limit, 0) };
  }

  const [subjects, feedbackRows, passedRows] = await Promise.all([
    loadSubjects(candidateIds),
    RecommendationFeedback.findAll({
      where: { userId: viewer.userId, targetUserId: { [Op.in]: candidateIds } },
      attributes: ["targetUserId", "feedback"],
    }),
    UserLike.findAll({
      where: { fromUserId: viewer.userId, action: "pass", toUserId: { [Op.in]: candidateIds } },
      attributes: ["toUserId"],
    }),
  ]);

  const feedbackMap = new Map(feedbackRows.map((r) => [Number(r.targetUserId), r.feedback]));
  const passedSet = new Set(passedRows.map((r) => Number(r.toUserId)));

  const scored = [];
  for (const id of candidateIds) {
    if (passedSet.has(id)) continue;
    const fb = feedbackMap.get(id);
    if (fb === "NOT_INTERESTED") continue;

    const subject = subjects.get(id);
    if (!subject || !isComplete(subject)) continue;

    // Non-negotiables & hard constraints are never overridden by feedback or high category scores.
    if (hardConstraintViolations(viewer, subject).length > 0) continue;

    if (q.moveInDate && subject.profile.moveInDate) {
      const diffDays = Math.abs(Date.parse(q.moveInDate) - Date.parse(subject.profile.moveInDate)) / 86_400_000;
      if (!Number.isNaN(diffDays) && diffDays > 60) continue;
    }

    const result = compatibility(viewer, subject);
    if (q.minCompatibility !== undefined && result.compatibilityScore < q.minCompatibility) continue;

    const rankBoost = fb ? FEEDBACK_SCORE_DELTA[fb] ?? 0 : 0;
    scored.push({
      subject,
      result,
      rankScore: result.compatibilityScore + rankBoost,
      feedback: fb ?? null,
    });
  }

  scored.sort(
    (a, b) =>
      b.rankScore - a.rankScore ||
      b.result.compatibilityScore - a.result.compatibilityScore ||
      a.subject.publicId.localeCompare(b.subject.publicId),
  );

  const start = offsetOf(q.page, q.limit);
  const pageItems = scored.slice(start, start + q.limit);

  return {
    recommendations: pageItems.map(({ subject, result, feedback }) => ({
      profile: serializeProfileCard(subject),
      compatibilityScore: result.compatibilityScore,
      breakdown: result.breakdown,
      strengths: result.strengths,
      potentialConflicts: result.potentialConflicts,
      locationCompatibility: result.locationCompatibility,
      budgetCompatibility: result.budgetCompatibility,
      moveInCompatibility: result.moveInCompatibility,
      explanation: result.explanation,
      feedback,
    })),
    pagination: buildPagination(q.page, q.limit, scored.length),
  };
}

async function getCompatibilityDetails(userId, targetPublicId) {
  const viewer = await requireCompleteViewer(userId);
  if (targetPublicId === viewer.publicId) {
    throw AppError.unprocessable("Validation failed", [
      { field: "userId", message: "You cannot compare compatibility with yourself" },
    ]);
  }

  const targetUser = await User.findOne({
    where: { publicId: targetPublicId, accountStatus: "active" },
    attributes: ["id"],
  });
  if (!targetUser) {
    throw AppError.notFound(PROFILE_UNAVAILABLE);
  }

  const [target, blocked] = await Promise.all([
    loadSubject(targetUser.id),
    isBlockedEitherWay(viewer.userId, targetUser.id),
  ]);

  if (!target || !isComplete(target) || blocked) {
    throw AppError.notFound(PROFILE_UNAVAILABLE);
  }

  const [result, enhanced] = await Promise.all([
    Promise.resolve(compatibility(viewer, target)),
    hasFeatureAccess(viewer.userId, "ENHANCED_COMPATIBILITY_INSIGHTS"),
  ]);
  return {
    targetUserId: target.publicId,
    profile: serializeProfileCard(target),
    ...result,
    enhancedInsightsAvailable: enhanced,
  };
}

async function submitFeedback(userId, input) {
  const viewer = await requireCompleteViewer(userId);
  const target = await resolveAvailableTarget(viewer, input.targetUserId, { requireCompatible: false });

  const [record] = await RecommendationFeedback.findOrCreate({
    where: { userId: viewer.userId, targetUserId: target.userId },
    defaults: {
      userId: viewer.userId,
      targetUserId: target.userId,
      feedback: input.feedback,
      reason: input.reason ?? null,
    },
  });

  if (record.feedback !== input.feedback || record.reason !== (input.reason ?? null)) {
    await record.update({
      feedback: input.feedback,
      reason: input.reason ?? null,
    });
  }

  return {
    targetUserId: target.publicId,
    feedback: record.feedback,
    reason: record.reason,
    updatedAt: record.updatedAt,
  };
}

module.exports = {
  getRecommendations,
  getCompatibilityDetails,
  submitFeedback,
};
