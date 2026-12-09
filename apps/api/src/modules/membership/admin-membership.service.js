"use strict";
const { Op } = require("sequelize");
const {
  AdminAuditLog,
  MembershipAuditLog,
  MembershipPlan,
  MembershipSubscription,
  PlanEntitlement,
  User,
  sequelize,
} = require("../../models/index.js");
const { AppError } = require("../../utils/app-error.js");
const { buildPagination, offsetOf } = require("../../utils/pagination.js");
const { del } = require("../../services/redisCache.service.js");
const { membershipActivePlansKey } = require("../../utils/redisKeys.js");
const membershipService = require("./membership.service.js");

async function listAllPlans() {
  const plans = await MembershipPlan.findAll({
    include: [{ model: PlanEntitlement, as: "entitlements" }],
    order: [["displayOrder", "ASC"], ["id", "ASC"]],
  });
  return {
    plans: plans.map((p) =>
      membershipService.serializePlan(p, membershipService.normalizeEntitlements(p.entitlements ?? [])),
    ),
  };
}

async function getPlanByPublicId(planPublicId) {
  const plan = await MembershipPlan.findOne({
    where: { publicId: planPublicId },
    include: [{ model: PlanEntitlement, as: "entitlements" }],
  });
  if (!plan) throw AppError.notFound("Membership plan not found");
  return {
    plan: membershipService.serializePlan(
      plan,
      membershipService.normalizeEntitlements(plan.entitlements ?? []),
    ),
  };
}

async function createPlan(actorUserId, input) {
  const existing = await MembershipPlan.findOne({ where: { planCode: input.planCode } });
  if (existing) {
    throw AppError.conflict(`Plan with code ${input.planCode} already exists`);
  }

  const plan = await sequelize.transaction(async (transaction) => {
    const created = await MembershipPlan.create(input, { transaction });
    await AdminAuditLog.create(
      {
        actorUserId,
        action: "MEMBERSHIP_PLAN_CREATED",
        targetType: "membership_plan",
        targetPublicId: created.publicId,
        details: { planCode: created.planCode },
      },
      { transaction },
    );
    return created;
  });

  await del(membershipActivePlansKey());
  return { plan: membershipService.serializePlan(plan, membershipService.normalizeEntitlements([])) };
}

async function updatePlan(actorUserId, planPublicId, input) {
  const plan = await MembershipPlan.findOne({
    where: { publicId: planPublicId },
    include: [{ model: PlanEntitlement, as: "entitlements" }],
  });
  if (!plan) throw AppError.notFound("Membership plan not found");

  await sequelize.transaction(async (transaction) => {
    await plan.update(input, { transaction });
    await AdminAuditLog.create(
      {
        actorUserId,
        action: "MEMBERSHIP_PLAN_UPDATED",
        targetType: "membership_plan",
        targetPublicId: plan.publicId,
        details: input,
      },
      { transaction },
    );
  });

  await del(membershipActivePlansKey());
  return {
    plan: membershipService.serializePlan(
      plan,
      membershipService.normalizeEntitlements(plan.entitlements ?? []),
    ),
  };
}

async function updatePlanStatus(actorUserId, planPublicId, isActive) {
  const plan = await MembershipPlan.findOne({
    where: { publicId: planPublicId },
    include: [{ model: PlanEntitlement, as: "entitlements" }],
  });
  if (!plan) throw AppError.notFound("Membership plan not found");
  if (plan.planCode === "FREE" && !isActive) {
    throw AppError.conflict("The default FREE plan cannot be deactivated");
  }

  await sequelize.transaction(async (transaction) => {
    await plan.update({ isActive }, { transaction });
    await AdminAuditLog.create(
      {
        actorUserId,
        action: "MEMBERSHIP_PLAN_STATUS_UPDATED",
        targetType: "membership_plan",
        targetPublicId: plan.publicId,
        details: { isActive },
      },
      { transaction },
    );
  });

  await del(membershipActivePlansKey());
  return {
    plan: membershipService.serializePlan(
      plan,
      membershipService.normalizeEntitlements(plan.entitlements ?? []),
    ),
  };
}

async function updatePlanEntitlements(actorUserId, planPublicId, entitlements) {
  const plan = await MembershipPlan.findOne({ where: { publicId: planPublicId } });
  if (!plan) throw AppError.notFound("Membership plan not found");

  await sequelize.transaction(async (transaction) => {
    for (const item of entitlements) {
      const [row] = await PlanEntitlement.findOrCreate({
        where: { planId: plan.id, featureCode: item.featureCode },
        defaults: {
          planId: plan.id,
          featureCode: item.featureCode,
          isEnabled: item.isEnabled,
          limitValue: item.limitValue ?? null,
          limitPeriod: item.limitPeriod ?? "NONE",
          configuration: item.configuration ?? null,
        },
        transaction,
      });
      await row.update(
        {
          isEnabled: item.isEnabled,
          limitValue: item.limitValue ?? null,
          limitPeriod: item.limitPeriod ?? "NONE",
          configuration: item.configuration ?? null,
        },
        { transaction },
      );
    }

    await AdminAuditLog.create(
      {
        actorUserId,
        action: "MEMBERSHIP_ENTITLEMENTS_UPDATED",
        targetType: "membership_plan",
        targetPublicId: plan.publicId,
        details: { updatedFeatures: entitlements.map((e) => e.featureCode) },
      },
      { transaction },
    );
  });

  await del(membershipActivePlansKey());
  return getPlanByPublicId(planPublicId);
}

function serializeSubscriptionRow(sub) {
  return {
    subscriptionId: sub.publicId,
    status: sub.status,
    startedAt: sub.startedAt,
    expiresAt: sub.expiresAt,
    cancelledAt: sub.cancelledAt,
    source: sub.source,
    plan: sub.plan
      ? {
          planId: sub.plan.publicId,
          planCode: sub.plan.planCode,
          planName: sub.plan.planName,
        }
      : null,
    user: sub.user
      ? {
          userId: sub.user.publicId,
          fullName: sub.user.fullName,
        }
      : null,
    createdAt: sub.createdAt,
    updatedAt: sub.updatedAt,
  };
}

async function listSubscriptions(q) {
  const where = {};
  if (q.status) where.status = q.status;

  const planInclude = {
    model: MembershipPlan,
    as: "plan",
    ...(q.planCode ? { where: { planCode: q.planCode.toUpperCase() } } : {}),
  };

  const { rows, count } = await MembershipSubscription.findAndCountAll({
    where,
    include: [
      planInclude,
      { model: User, as: "user", attributes: ["id", "publicId", "fullName"] },
    ],
    order: [["createdAt", "DESC"]],
    limit: q.limit,
    offset: offsetOf(q.page, q.limit),
  });

  return {
    subscriptions: rows.map(serializeSubscriptionRow),
    pagination: buildPagination(q.page, q.limit, count),
  };
}

async function getSubscription(subscriptionPublicId) {
  const sub = await MembershipSubscription.findOne({
    where: { publicId: subscriptionPublicId },
    include: [
      { model: MembershipPlan, as: "plan" },
      { model: User, as: "user", attributes: ["id", "publicId", "fullName"] },
    ],
  });
  if (!sub) throw AppError.notFound("Subscription not found");
  return { subscription: serializeSubscriptionRow(sub) };
}

async function assignUserMembership(actorUserId, userPublicId, input) {
  const user = await User.findOne({
    where: { publicId: userPublicId, accountStatus: { [Op.ne]: "deactivated" } },
    attributes: ["id", "publicId"],
  });
  if (!user) throw AppError.notFound("Target user not found");

  const created = await membershipService.assignMembership(user.id, input.planId, {
    durationDays: input.durationDays,
    expiresAt: input.expiresAt,
    reason: input.reason,
    adminUserId: actorUserId,
    source: "ADMIN",
  });

  await AdminAuditLog.create({
    actorUserId,
    action: "USER_MEMBERSHIP_ASSIGNED",
    targetType: "membership_subscription",
    targetPublicId: created.publicId,
    details: { userId: user.publicId, planId: input.planId, reason: input.reason },
  });

  return getSubscription(created.publicId);
}

async function revokeSubscription(actorUserId, subscriptionPublicId, reason) {
  const sub = await MembershipSubscription.findOne({ where: { publicId: subscriptionPublicId } });
  if (!sub) throw AppError.notFound("Subscription not found");
  if (sub.status !== "ACTIVE") {
    throw AppError.conflict(`Cannot revoke subscription with status ${sub.status}`);
  }

  await sequelize.transaction(async (transaction) => {
    await sub.update({ status: "REVOKED" }, { transaction });
    await MembershipAuditLog.create(
      {
        userId: sub.userId,
        adminUserId: actorUserId,
        action: "ADMIN_REVOKED_MEMBERSHIP",
        oldValue: { subscriptionId: sub.publicId, status: "ACTIVE" },
        newValue: { subscriptionId: sub.publicId, status: "REVOKED" },
        reason,
      },
      { transaction },
    );
    await AdminAuditLog.create(
      {
        actorUserId,
        action: "USER_MEMBERSHIP_REVOKED",
        targetType: "membership_subscription",
        targetPublicId: sub.publicId,
        details: { reason },
      },
      { transaction },
    );
  });

  return getSubscription(sub.publicId);
}

module.exports = {
  listAllPlans,
  getPlanByPublicId,
  createPlan,
  updatePlan,
  updatePlanStatus,
  updatePlanEntitlements,
  listSubscriptions,
  getSubscription,
  assignUserMembership,
  revokeSubscription,
};
