"use strict";
const { Op } = require("sequelize");
const {
  AdminAuditLog,
  AssistedMatchingRequest,
  PropertyAmenity,
  PropertyListing,
  PropertyListingReport,
  RefreshToken,
  User,
  UserReport,
  UserVerification,
  sequelize,
} = require("../../models/index.js");
const { AppError } = require("../../utils/app-error.js");
const { resolvePrivateVerificationPath } = require("../../utils/file-storage.js");
const { buildPagination, offsetOf } = require("../../utils/pagination.js");
const { serializeAssistedRequest } = require("../assisted-matching/assisted-matching.service.js");
const { LISTING_INCLUDES, loadOwnerMetaMap, serializeListing } = require("../listings/listings.service.js");
const { isBlockedEitherWay, isComplete, loadSubjects } = require("../matching/subjects.repository.js");
const { createNotification } = require("../notifications/notifications.service.js");

async function recordAuditLog({ actorUserId, action, targetType, targetPublicId, details = null }, transaction) {
  return AdminAuditLog.create(
    {
      actorUserId,
      action,
      targetType,
      targetPublicId,
      details,
    },
    { transaction },
  );
}

function serializeAdminUser(u) {
  return {
    userId: u.publicId,
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    accountStatus: u.accountStatus.toUpperCase(),
    statusReason: u.statusReason ?? null,
    statusUpdatedAt: u.statusUpdatedAt ? u.statusUpdatedAt.toISOString() : null,
    isEmailVerified: Boolean(u.isEmailVerified),
    createdAt: u.createdAt.toISOString(),
  };
}

function serializeAdminVerification(v, userMap) {
  const owner = userMap?.get(Number(v.userId));
  const reviewer = v.reviewedBy ? userMap?.get(Number(v.reviewedBy)) : undefined;
  return {
    verificationId: v.publicId,
    verificationType: v.verificationType,
    status: v.status,
    documentType: v.documentType,
    documentMimeType: v.documentMimeType,
    documentSizeBytes: v.documentSizeBytes,
    submittedAt: v.submittedAt.toISOString(),
    reviewedAt: v.reviewedAt ? v.reviewedAt.toISOString() : null,
    rejectionReason: v.rejectionReason ?? null,
    user: owner ? { userId: owner.publicId, fullName: owner.fullName, email: owner.email } : null,
    reviewedBy: reviewer ? { userId: reviewer.publicId, fullName: reviewer.fullName } : null,
  };
}

function serializeAdminReport(r, userMap) {
  const reporter = userMap?.get(Number(r.reporterUserId));
  const reported = userMap?.get(Number(r.reportedUserId));
  const reviewer = r.reviewedByUserId ? userMap?.get(Number(r.reviewedByUserId)) : undefined;
  return {
    reportId: r.publicId,
    reason: r.reason,
    description: r.description,
    status: r.status.toUpperCase(),
    moderationAction: r.moderationAction ?? null,
    resolutionNotes: r.resolutionNotes ?? null,
    resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
    reporter: reporter ? { userId: reporter.publicId, fullName: reporter.fullName } : null,
    reportedUser: reported
      ? { userId: reported.publicId, fullName: reported.fullName, accountStatus: reported.accountStatus.toUpperCase() }
      : null,
    reviewedBy: reviewer ? { userId: reviewer.publicId, fullName: reviewer.fullName } : null,
  };
}

async function loadUsersMap(ids) {
  const uniqueIds = [...new Set(ids.filter((id) => id != null).map(Number))];
  if (!uniqueIds.length) return new Map();
  const users = await User.findAll({
    where: { id: { [Op.in]: uniqueIds } },
    attributes: ["id", "publicId", "fullName", "email", "role", "accountStatus"],
  });
  return new Map(users.map((u) => [Number(u.id), u]));
}

/* ------------------------------------------------------------------ */
/* Verifications                                                       */
/* ------------------------------------------------------------------ */

async function listVerifications(q) {
  const where = q.status ? { status: q.status } : {};
  const { rows, count } = await UserVerification.findAndCountAll({
    where,
    order: [["submittedAt", "DESC"], ["id", "DESC"]],
    limit: q.limit,
    offset: offsetOf(q.page, q.limit),
  });
  const userMap = await loadUsersMap(rows.flatMap((v) => [v.userId, v.reviewedBy]));
  return {
    verifications: rows.map((v) => serializeAdminVerification(v, userMap)),
    pagination: buildPagination(q.page, q.limit, count),
  };
}

async function getVerification(verificationId) {
  const v = await UserVerification.findOne({ where: { publicId: verificationId } });
  if (!v) throw AppError.notFound("Verification not found");
  const userMap = await loadUsersMap([v.userId, v.reviewedBy]);
  return { verification: serializeAdminVerification(v, userMap) };
}

async function getVerificationDocument(actorUserId, verificationId) {
  const v = await UserVerification.findOne({ where: { publicId: verificationId } });
  if (!v) throw AppError.notFound("Verification not found");
  const filePath = resolvePrivateVerificationPath(v.documentStorageKey);
  await recordAuditLog({
    actorUserId,
    action: "VIEW_VERIFICATION_DOCUMENT",
    targetType: "user_verification",
    targetPublicId: v.publicId,
    details: { documentType: v.documentType },
  });
  return { filePath, mimeType: v.documentMimeType };
}

async function reviewVerification(actorUserId, verificationId, input) {
  return sequelize.transaction(async (transaction) => {
    const v = await UserVerification.findOne({
      where: { publicId: verificationId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!v) throw AppError.notFound("Verification not found");
    if (Number(v.userId) === Number(actorUserId)) {
      throw AppError.forbidden("You cannot review or approve your own verification submission", "FORBIDDEN");
    }
    if (v.status !== "PENDING") {
      throw AppError.conflict(`Cannot review a verification with status ${v.status}`);
    }

    const now = new Date();
    const rejectionReason = input.status === "APPROVED" ? null : (input.reason ?? null);
    await v.update(
      {
        status: input.status,
        reviewedAt: now,
        reviewedBy: actorUserId,
        rejectionReason,
      },
      { transaction },
    );
    await v.reload({ transaction });

    await recordAuditLog(
      {
        actorUserId,
        action: `VERIFICATION_${input.status}`,
        targetType: "user_verification",
        targetPublicId: v.publicId,
        details: { status: input.status, reason: rejectionReason },
      },
      transaction,
    );

    const userMap = await loadUsersMap([v.userId, v.reviewedBy]);
    return { verification: serializeAdminVerification(v, userMap) };
  });
}

/* ------------------------------------------------------------------ */
/* Reports                                                             */
/* ------------------------------------------------------------------ */

async function listReports(q) {
  const where = q.status ? { status: q.status.toLowerCase() } : {};
  const { rows, count } = await UserReport.findAndCountAll({
    where,
    order: [["createdAt", "DESC"], ["id", "DESC"]],
    limit: q.limit,
    offset: offsetOf(q.page, q.limit),
  });
  const userMap = await loadUsersMap(rows.flatMap((r) => [r.reporterUserId, r.reportedUserId, r.reviewedByUserId]));
  return {
    reports: rows.map((r) => serializeAdminReport(r, userMap)),
    pagination: buildPagination(q.page, q.limit, count),
  };
}

async function getReport(reportId) {
  const r = await UserReport.findOne({ where: { publicId: reportId } });
  if (!r) throw AppError.notFound("Report not found");
  const userMap = await loadUsersMap([r.reporterUserId, r.reportedUserId, r.reviewedByUserId]);
  return { report: serializeAdminReport(r, userMap) };
}

async function updateReportStatus(actorUserId, reportId, input) {
  return sequelize.transaction(async (transaction) => {
    const r = await UserReport.findOne({
      where: { publicId: reportId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!r) throw AppError.notFound("Report not found");

    const nextStatus = input.status.toLowerCase();
    const isResolved = nextStatus === "resolved" || nextStatus === "dismissed";

    await r.update(
      {
        status: nextStatus,
        reviewedByUserId: actorUserId,
        moderationAction: input.moderationAction ?? r.moderationAction,
        resolutionNotes: input.resolutionNotes ?? r.resolutionNotes,
        resolvedAt: isResolved ? new Date() : null,
      },
      { transaction },
    );
    await r.reload({ transaction });

    await recordAuditLog(
      {
        actorUserId,
        action: "REPORT_STATUS_UPDATED",
        targetType: "user_report",
        targetPublicId: r.publicId,
        details: {
          status: input.status,
          moderationAction: input.moderationAction ?? null,
        },
      },
      transaction,
    );

    const userMap = await loadUsersMap([r.reporterUserId, r.reportedUserId, r.reviewedByUserId]);
    return { report: serializeAdminReport(r, userMap) };
  });
}

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

async function listUsers(q) {
  const where = {};
  if (q.status) where.accountStatus = q.status.toLowerCase();
  if (q.role) where.role = q.role;
  if (q.search) {
    where[Op.or] = [
      { fullName: { [Op.like]: `%${q.search}%` } },
      { email: { [Op.like]: `%${q.search}%` } },
    ];
  }

  const { rows, count } = await User.findAndCountAll({
    where,
    order: [["createdAt", "DESC"], ["id", "DESC"]],
    limit: q.limit,
    offset: offsetOf(q.page, q.limit),
  });

  return {
    users: rows.map(serializeAdminUser),
    pagination: buildPagination(q.page, q.limit, count),
  };
}

async function getUser(userId) {
  const user = await User.findOne({ where: { publicId: userId } });
  if (!user) throw AppError.notFound("User not found");
  return { user: serializeAdminUser(user) };
}

async function updateUserStatus(actorUserId, actorRole, targetPublicId, input) {
  return sequelize.transaction(async (transaction) => {
    const target = await User.findOne({
      where: { publicId: targetPublicId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!target) throw AppError.notFound("User not found");

    if (Number(target.id) === Number(actorUserId)) {
      throw AppError.forbidden("You cannot change your own account status", "FORBIDDEN");
    }
    if (target.role === "super_admin") {
      throw AppError.forbidden("Super admin accounts cannot be moderated via this endpoint", "FORBIDDEN");
    }
    if (target.role === "admin" && actorRole !== "super_admin") {
      throw AppError.forbidden("Only super_admin can change the status of an admin account", "FORBIDDEN");
    }

    const nextStatus = input.status.toLowerCase();
    const now = new Date();
    const reason = nextStatus === "active" ? null : (input.reason ?? null);

    await target.update(
      {
        accountStatus: nextStatus,
        statusReason: reason,
        statusUpdatedAt: now,
        statusUpdatedBy: actorUserId,
      },
      { transaction },
    );

    // Revoke active refresh sessions when suspending or deactivating.
    if (nextStatus !== "active") {
      await RefreshToken.update(
        { revokedAt: now },
        { where: { userId: target.id, revokedAt: { [Op.is]: null } }, transaction },
      );
    }

    await recordAuditLog(
      {
        actorUserId,
        action: `USER_STATUS_${input.status}`,
        targetType: "user",
        targetPublicId: target.publicId,
        details: { status: input.status, reason },
      },
      transaction,
    );

    await target.reload({ transaction });
    return { user: serializeAdminUser(target) };
  });
}

async function listAuditLogs(q) {
  const { rows, count } = await AdminAuditLog.findAndCountAll({
    order: [["id", "DESC"]],
    limit: q.limit,
    offset: offsetOf(q.page, q.limit),
  });
  const actorMap = await loadUsersMap(rows.map((l) => l.actorUserId));
  return {
    auditLogs: rows.map((l) => {
      const actor = actorMap.get(Number(l.actorUserId));
      return {
        auditLogId: l.publicId,
        action: l.action,
        targetType: l.targetType,
        targetId: l.targetPublicId,
        details: l.details,
        actor: actor ? { userId: actor.publicId, fullName: actor.fullName, role: actor.role } : null,
        createdAt: l.createdAt.toISOString(),
      };
    }),
    pagination: buildPagination(q.page, q.limit, count),
  };
}

exports.listVerifications = listVerifications;
exports.getVerification = getVerification;
exports.getVerificationDocument = getVerificationDocument;
exports.reviewVerification = reviewVerification;
exports.listReports = listReports;
exports.getReport = getReport;
exports.updateReportStatus = updateReportStatus;
exports.listUsers = listUsers;
exports.getUser = getUser;
exports.updateUserStatus = updateUserStatus;
exports.listAuditLogs = listAuditLogs;

/* ------------------------------------------------------------------ */
/* Listings & Listing Reports & Amenities (Phase 6A)                   */
/* ------------------------------------------------------------------ */

async function listAdminListings(q) {
  const where = {};
  if (q.moderationStatus) where.moderationStatus = q.moderationStatus;
  if (q.status) where.status = q.status;

  const { rows, count } = await PropertyListing.findAndCountAll({
    where,
    include: LISTING_INCLUDES,
    distinct: true,
    order: [["createdAt", "DESC"], ["id", "DESC"]],
    limit: q.limit,
    offset: offsetOf(q.page, q.limit),
  });
  const metaMap = await loadOwnerMetaMap(rows.map((l) => l.ownerId));
  return {
    listings: rows.map((l) =>
      serializeListing(l, { ownerMeta: metaMap.get(Number(l.ownerId)), includeModeration: true }),
    ),
    pagination: buildPagination(q.page, q.limit, count),
  };
}

async function getAdminListing(listingPublicId) {
  const listing = await PropertyListing.findOne({
    where: { publicId: listingPublicId },
    include: LISTING_INCLUDES,
  });
  if (!listing) throw AppError.notFound("Listing not found");
  const metaMap = await loadOwnerMetaMap([listing.ownerId]);
  return {
    listing: serializeListing(listing, { ownerMeta: metaMap.get(Number(listing.ownerId)), includeModeration: true }),
  };
}

async function moderateListing(actorUserId, listingPublicId, input) {
  const updated = await sequelize.transaction(async (transaction) => {
    const listing = await PropertyListing.findOne({
      where: { publicId: listingPublicId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!listing) throw AppError.notFound("Listing not found");
    if (Number(listing.ownerId) === Number(actorUserId)) {
      throw AppError.forbidden("You cannot moderate or approve your own listing");
    }

    const now = new Date();
    const updates = {
      moderatedBy: actorUserId,
      moderatedAt: now,
      moderationReason: input.action === "APPROVE" ? null : (input.reason ?? null),
    };
    if (input.action === "APPROVE") {
      updates.moderationStatus = "APPROVED";
    } else if (input.action === "REJECT") {
      updates.moderationStatus = "REJECTED";
    } else if (input.action === "SUSPEND") {
      updates.moderationStatus = "REJECTED";
      updates.status = "INACTIVE";
    }

    await listing.update(updates, { transaction });
    await recordAuditLog(
      {
        actorUserId,
        action: `LISTING_${input.action}`,
        targetType: "property_listing",
        targetPublicId: listing.publicId,
        details: { action: input.action, reason: updates.moderationReason },
      },
      transaction,
    );

    return PropertyListing.findByPk(listing.id, { include: LISTING_INCLUDES, transaction });
  });

  await createNotification({
    userId: Number(updated.ownerId),
    type: "CHAT_ACTIVITY",
    title: `Listing ${input.action === "APPROVE" ? "approved" : input.action === "REJECT" ? "rejected" : "suspended"}`,
    body:
      input.action === "APPROVE"
        ? `Your listing "${updated.title}" is now live.`
        : `Your listing "${updated.title}" was ${input.action.toLowerCase()}ed: ${updated.moderationReason}`,
    referenceId: updated.publicId,
  });

  const metaMap = await loadOwnerMetaMap([updated.ownerId]);
  return {
    listing: serializeListing(updated, { ownerMeta: metaMap.get(Number(updated.ownerId)), includeModeration: true }),
  };
}

async function listAdminListingReports(q) {
  const where = q.status ? { status: q.status } : {};
  const { rows, count } = await PropertyListingReport.findAndCountAll({
    where,
    order: [["createdAt", "DESC"], ["id", "DESC"]],
    limit: q.limit,
    offset: offsetOf(q.page, q.limit),
  });
  const listingIds = [...new Set(rows.map((r) => Number(r.listingId)))];
  const listings = listingIds.length
    ? await PropertyListing.findAll({ where: { id: { [Op.in]: listingIds } }, attributes: ["id", "publicId", "title"] })
    : [];
  const listingById = new Map(listings.map((l) => [Number(l.id), l]));
  const userMap = await loadUsersMap(rows.flatMap((r) => [r.reportedBy, r.reviewedBy]));

  return {
    reports: rows.map((r) => {
      const l = listingById.get(Number(r.listingId));
      const reporter = userMap.get(Number(r.reportedBy));
      const reviewer = r.reviewedBy ? userMap.get(Number(r.reviewedBy)) : undefined;
      return {
        reportId: r.publicId,
        reason: r.reason,
        description: r.description,
        status: r.status,
        resolutionNotes: r.resolutionNotes ?? null,
        reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
        listing: l ? { listingId: l.publicId, title: l.title } : null,
        reporter: reporter ? { userId: reporter.publicId, fullName: reporter.fullName } : null,
        reviewedBy: reviewer ? { userId: reviewer.publicId, fullName: reviewer.fullName } : null,
      };
    }),
    pagination: buildPagination(q.page, q.limit, count),
  };
}

async function updateAdminListingReportStatus(actorUserId, reportPublicId, input) {
  return sequelize.transaction(async (transaction) => {
    const r = await PropertyListingReport.findOne({
      where: { publicId: reportPublicId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!r) throw AppError.notFound("Listing report not found");

    const isDone = input.status === "RESOLVED" || input.status === "DISMISSED";
    await r.update(
      {
        status: input.status,
        reviewedBy: actorUserId,
        reviewedAt: isDone ? new Date() : null,
        resolutionNotes: input.resolutionNotes ?? r.resolutionNotes,
      },
      { transaction },
    );
    await r.reload({ transaction });

    await recordAuditLog(
      {
        actorUserId,
        action: "LISTING_REPORT_UPDATED",
        targetType: "property_listing_report",
        targetPublicId: r.publicId,
        details: { status: input.status },
      },
      transaction,
    );

    return {
      report: {
        reportId: r.publicId,
        reason: r.reason,
        description: r.description,
        status: r.status,
        resolutionNotes: r.resolutionNotes ?? null,
        reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
      },
    };
  });
}

async function createAmenity(actorUserId, input) {
  const existing = await PropertyAmenity.findOne({ where: { name: input.name } });
  if (existing) throw AppError.conflict("Amenity already exists");
  const created = await PropertyAmenity.create({
    name: input.name,
    icon: input.icon ?? null,
    isActive: true,
  });
  await recordAuditLog({
    actorUserId,
    action: "AMENITY_CREATED",
    targetType: "property_amenity",
    targetPublicId: String(created.id),
    details: { name: created.name },
  });
  return { amenity: { id: created.id, name: created.name, icon: created.icon, isActive: Boolean(created.isActive) } };
}

async function updateAmenity(actorUserId, amenityId, input) {
  const amenity = await PropertyAmenity.findByPk(amenityId);
  if (!amenity) throw AppError.notFound("Amenity not found");
  await amenity.update(input);
  await recordAuditLog({
    actorUserId,
    action: "AMENITY_UPDATED",
    targetType: "property_amenity",
    targetPublicId: String(amenity.id),
    details: input,
  });
  return { amenity: { id: amenity.id, name: amenity.name, icon: amenity.icon, isActive: Boolean(amenity.isActive) } };
}

exports.listAdminListings = listAdminListings;
exports.getAdminListing = getAdminListing;
exports.moderateListing = moderateListing;
exports.listAdminListingReports = listAdminListingReports;
exports.updateAdminListingReportStatus = updateAdminListingReportStatus;
exports.createAmenity = createAmenity;
exports.updateAmenity = updateAmenity;

async function listAssistedMatchingRequests(q) {
  const where = {};
  if (q.status) where.status = q.status;
  if (q.city) where.preferredCity = q.city.toLowerCase();
  if (q.minBudget !== undefined) where.budgetMax = { [Op.gte]: q.minBudget };
  if (q.maxBudget !== undefined) where.budgetMin = { [Op.lte]: q.maxBudget };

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
    requests: rows.map((r) => ({
      ...serializeAssistedRequest(r, subjects),
      adminNotes: r.adminNotes,
    })),
    pagination: buildPagination(q.page, q.limit, count),
  };
}

async function getAssistedMatchingRequest(publicId) {
  const row = await AssistedMatchingRequest.findOne({ where: { publicId } });
  if (!row) throw AppError.notFound("Assisted matching request not found");

  const ids = [Number(row.requesterId)];
  if (row.suggestedUserId) ids.push(Number(row.suggestedUserId));
  const subjects = await loadSubjects(ids);

  return {
    request: {
      ...serializeAssistedRequest(row, subjects),
      adminNotes: row.adminNotes,
    },
  };
}

async function updateAssistedMatchingRequest(actorUserId, publicId, input) {
  const row = await AssistedMatchingRequest.findOne({ where: { publicId } });
  if (!row) throw AppError.notFound("Assisted matching request not found");

  const updates = {
    assignedAdminId: actorUserId,
    reviewedAt: new Date(),
  };

  if (input.adminNotes !== undefined) {
    updates.adminNotes = input.adminNotes ?? null;
  }

  if (input.suggestedUserId !== undefined) {
    if (input.suggestedUserId === null) {
      updates.suggestedUserId = null;
      updates.requesterDecision = "PENDING";
      updates.suggestedUserDecision = "PENDING";
    } else {
      const targetUser = await User.findOne({
        where: { publicId: input.suggestedUserId, accountStatus: "active" },
        attributes: ["id"],
      });
      if (!targetUser) throw AppError.notFound("Suggested user not found or inactive");
      if (Number(targetUser.id) === Number(row.requesterId)) {
        throw AppError.unprocessable("Validation failed", [
          { field: "suggestedUserId", message: "Cannot suggest the requester to themselves" },
        ]);
      }
      if (await isBlockedEitherWay(Number(row.requesterId), Number(targetUser.id))) {
        throw AppError.conflict("Cannot suggest a user who has a block with the requester");
      }
      const subjects = await loadSubjects([Number(row.requesterId), Number(targetUser.id)]);
      const targetSubject = subjects.get(Number(targetUser.id));
      if (!targetSubject || !isComplete(targetSubject)) {
        throw AppError.unprocessable("Validation failed", [
          { field: "suggestedUserId", message: "Suggested user does not have a complete profile" },
        ]);
      }
      updates.suggestedUserId = targetUser.id;
      updates.requesterDecision = "PENDING";
      updates.suggestedUserDecision = "PENDING";
      if (!input.status) updates.status = "SUGGESTED";
    }
  }

  if (input.status) {
    if (input.status === "SUGGESTED" && !(updates.suggestedUserId ?? row.suggestedUserId)) {
      throw AppError.unprocessable("Validation failed", [
        { field: "suggestedUserId", message: "A suggestedUserId is required when status is SUGGESTED" },
      ]);
    }
    updates.status = input.status;
  }

  await row.update(updates);
  await recordAuditLog({
    actorUserId,
    action: "ASSISTED_MATCHING_UPDATED",
    targetType: "assisted_matching_request",
    targetPublicId: row.publicId,
    details: { status: row.status, suggestedUserId: input.suggestedUserId ?? null },
  });

  const ids = [Number(row.requesterId)];
  if (row.suggestedUserId) ids.push(Number(row.suggestedUserId));
  const subjects = await loadSubjects(ids);

  return {
    request: {
      ...serializeAssistedRequest(row, subjects),
      adminNotes: row.adminNotes,
    },
  };
}

exports.listAssistedMatchingRequests = listAssistedMatchingRequests;
exports.getAssistedMatchingRequest = getAssistedMatchingRequest;
exports.updateAssistedMatchingRequest = updateAssistedMatchingRequest;
