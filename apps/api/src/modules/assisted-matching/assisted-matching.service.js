"use strict";
const { Op } = require("sequelize");
const { AssistedMatchingRequest, User } = require("../../models/index.js");
const { AppError } = require("../../utils/app-error.js");
const { buildPagination, offsetOf } = require("../../utils/pagination.js");
const { compatibility } = require("../matching/matching.service.js");
const { serializeProfileCard } = require("../matching/profile-card.serializer.js");
const { isBlockedEitherWay, isComplete, loadSubjects } = require("../matching/subjects.repository.js");
const { consumeFeatureUsage, hasFeatureAccess } = require("../membership/membership.service.js");

function serializeAssistedRequest(row, subjectsMap) {
  const requesterSubject = subjectsMap?.get(Number(row.requesterId));
  const suggestedSubject = row.suggestedUserId ? subjectsMap?.get(Number(row.suggestedUserId)) : null;

  let compatibilitySummary = null;
  if (requesterSubject && suggestedSubject && isComplete(requesterSubject) && isComplete(suggestedSubject)) {
    const res = compatibility(requesterSubject, suggestedSubject);
    compatibilitySummary = {
      compatibilityScore: res.compatibilityScore,
      isEligible: res.isEligible,
      explanation: res.explanation,
    };
  }

  return {
    requestId: row.publicId,
    status: row.status,
    preferredCity: row.preferredCity,
    preferredLocalities: row.preferredLocalities ?? [],
    budgetMin: row.budgetMin,
    budgetMax: row.budgetMax,
    moveInDate: row.moveInDate,
    notes: row.notes,
    requesterDecision: row.requesterDecision,
    suggestedUserDecision: row.suggestedUserDecision,
    requester: requesterSubject ? serializeProfileCard(requesterSubject) : null,
    suggestedUser: suggestedSubject ? serializeProfileCard(suggestedSubject) : null,
    compatibility: compatibilitySummary,
    reviewedAt: row.reviewedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

async function createRequest(userId, input) {
  const user = await User.findByPk(userId, { attributes: ["id", "accountStatus"] });
  if (!user || user.accountStatus !== "active") {
    throw AppError.forbidden("Account is not active");
  }

  let priorityTier = "STANDARD";
  if (await hasFeatureAccess(userId, "ASSISTED_MATCHING_PRIORITY")) {
    try {
      await consumeFeatureUsage(userId, "ASSISTED_MATCHING_PRIORITY");
      priorityTier = "PRIORITY";
    } catch {
      // Standard assisted matching remains free even if monthly priority quota is exhausted.
    }
  }

  const row = await AssistedMatchingRequest.create({
    requesterId: userId,
    preferredCity: input.preferredCity ? input.preferredCity.toLowerCase() : null,
    preferredLocalities: input.preferredLocalities ?? null,
    budgetMin: input.budgetMin ?? null,
    budgetMax: input.budgetMax ?? null,
    moveInDate: input.moveInDate ?? null,
    notes: input.notes ?? null,
    status: "REQUESTED",
  });

  const subjects = await loadSubjects([userId]);
  return {
    ...serializeAssistedRequest(row, subjects),
    priorityTier,
  };
}

async function listMyRequests(userId, q) {
  const where = {
    [Op.or]: [{ requesterId: userId }, { suggestedUserId: userId }],
  };
  const { rows, count } = await AssistedMatchingRequest.findAndCountAll({
    where,
    order: [["createdAt", "DESC"]],
    limit: q.limit,
    offset: offsetOf(q.page, q.limit),
  });

  const ids = [];
  for (const r of rows) {
    ids.push(Number(r.requesterId));
    if (r.suggestedUserId) ids.push(Number(r.suggestedUserId));
  }
  const subjects = await loadSubjects(ids);

  return {
    requests: rows.map((r) => serializeAssistedRequest(r, subjects)),
    pagination: buildPagination(q.page, q.limit, count),
  };
}

async function respondToSuggestion(userId, publicId, decision) {
  const row = await AssistedMatchingRequest.findOne({ where: { publicId } });
  if (!row) {
    throw AppError.notFound("Assisted matching request not found");
  }

  const isRequester = Number(row.requesterId) === Number(userId);
  const isSuggested = row.suggestedUserId != null && Number(row.suggestedUserId) === Number(userId);
  if (!isRequester && !isSuggested) {
    throw AppError.forbidden("You are not a participant in this assisted matching request");
  }
  if (!["SUGGESTED", "ACCEPTED"].includes(row.status) || !row.suggestedUserId) {
    throw AppError.conflict("No active suggestion to respond to");
  }

  if (await isBlockedEitherWay(Number(row.requesterId), Number(row.suggestedUserId))) {
    throw AppError.conflict("Cannot accept suggestion because a block exists between users");
  }

  const updates = {};
  if (isRequester) updates.requesterDecision = decision;
  if (isSuggested) updates.suggestedUserDecision = decision;

  const nextReqDecision = updates.requesterDecision ?? row.requesterDecision;
  const nextSugDecision = updates.suggestedUserDecision ?? row.suggestedUserDecision;

  if (nextReqDecision === "DECLINED" || nextSugDecision === "DECLINED") {
    updates.status = "DECLINED";
  } else if (nextReqDecision === "ACCEPTED" && nextSugDecision === "ACCEPTED") {
    // Never auto-create a mutual match; both users must confirm via the standard matching flow.
    updates.status = "ACCEPTED";
  }

  await row.update(updates);
  const subjects = await loadSubjects([Number(row.requesterId), Number(row.suggestedUserId)]);

  return {
    request: serializeAssistedRequest(row, subjects),
    requiresMutualLike: row.status === "ACCEPTED",
  };
}

module.exports = {
  serializeAssistedRequest,
  createRequest,
  listMyRequests,
  respondToSuggestion,
};
