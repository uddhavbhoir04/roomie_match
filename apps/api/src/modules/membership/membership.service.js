"use strict";
const { Op } = require("sequelize");
const { FEATURE_CODES } = require("../../constants/membership.js");
const {
  MembershipAuditLog,
  MembershipPlan,
  MembershipSubscription,
  MembershipUsage,
  PlanEntitlement,
  sequelize,
} = require("../../models/index.js");
const { AppError } = require("../../utils/app-error.js");

function getPeriodWindow(limitPeriod, now = new Date()) {
  const start = new Date(now);
  const end = new Date(now);
  if (limitPeriod === "DAILY") {
    start.setUTCHours(0, 0, 0, 0);
    end.setUTCHours(23, 59, 59, 999);
    return { periodStart: start, periodEnd: end };
  }
  if (limitPeriod === "WEEKLY") {
    const day = start.getUTCDay();
    const diff = (day + 6) % 7; // Monday start
    start.setUTCDate(start.getUTCDate() - diff);
    start.setUTCHours(0, 0, 0, 0);
    end.setTime(start.getTime() + 7 * 86_400_000 - 1);
    return { periodStart: start, periodEnd: end };
  }
  if (limitPeriod === "MONTHLY") {
    start.setUTCDate(1);
    start.setUTCHours(0, 0, 0, 0);
    end.setUTCMonth(start.getUTCMonth() + 1, 0);
    end.setUTCHours(23, 59, 59, 999);
    return { periodStart: start, periodEnd: end };
  }
  if (limitPeriod === "LIFETIME") {
    return {
      periodStart: new Date("2020-01-01T00:00:00.000Z"),
      periodEnd: new Date("2099-12-31T23:59:59.999Z"),
    };
  }
  return null;
}

function serializePlan(plan, entitlements = []) {
  return {
    planId: plan.publicId,
    planCode: plan.planCode,
    planName: plan.planName,
    description: plan.description,
    billingInterval: plan.billingInterval,
    priceAmount: Number(plan.priceAmount ?? 0),
    currency: plan.currency,
    durationDays: plan.durationDays,
    isActive: Boolean(plan.isActive),
    displayOrder: plan.displayOrder,
    entitlements: entitlements.map((e) => ({
      featureCode: e.featureCode,
      isEnabled: Boolean(e.isEnabled),
      limitValue: e.limitValue ?? null,
      limitPeriod: e.limitPeriod,
      configuration: e.configuration ?? null,
    })),
  };
}

function normalizeEntitlements(entitlementRows = []) {
  const byCode = new Map(entitlementRows.map((e) => [e.featureCode, e]));
  return FEATURE_CODES.map((code) => {
    const row = byCode.get(code);
    return {
      featureCode: code,
      isEnabled: row ? Boolean(row.isEnabled) : code === "MEMBERSHIP_INSIGHTS",
      limitValue: row ? row.limitValue ?? null : null,
      limitPeriod: row ? row.limitPeriod : "NONE",
      configuration: row ? row.configuration ?? null : null,
    };
  });
}

async function getFreePlanWithEntitlements(transaction) {
  const freePlan = await MembershipPlan.findOne({
    where: { planCode: "FREE" },
    include: [{ model: PlanEntitlement, as: "entitlements" }],
    transaction,
  });
  if (!freePlan) {
    return {
      plan: {
        publicId: "free-default",
        planCode: "FREE",
        planName: "Free",
        description: "Default free membership",
        billingInterval: "FREE",
        priceAmount: 0,
        currency: "INR",
        durationDays: null,
        isActive: true,
        displayOrder: 1,
      },
      entitlements: normalizeEntitlements([]),
    };
  }
  return {
    plan: freePlan,
    entitlements: normalizeEntitlements(freePlan.entitlements ?? []),
  };
}

async function expireOverdueForUser(userId, now = new Date(), transaction) {
  const overdue = await MembershipSubscription.findAll({
    where: {
      userId,
      status: "ACTIVE",
      expiresAt: { [Op.lte]: now },
    },
    transaction,
  });
  for (const sub of overdue) {
    await sub.update({ status: "EXPIRED" }, { transaction });
    await MembershipAuditLog.create(
      {
        userId,
        adminUserId: null,
        action: "SUBSCRIPTION_EXPIRED",
        oldValue: { subscriptionId: sub.publicId, status: "ACTIVE" },
        newValue: { subscriptionId: sub.publicId, status: "EXPIRED" },
        reason: "Subscription expired past expiresAt",
      },
      { transaction },
    );
  }
}

async function getUserMembership(userId) {
  const now = new Date();
  await expireOverdueForUser(userId, now);

  const activeSub = await MembershipSubscription.findOne({
    where: {
      userId,
      status: "ACTIVE",
      startedAt: { [Op.lte]: now },
      [Op.or]: [{ expiresAt: null }, { expiresAt: { [Op.gt]: now } }],
    },
    include: [
      {
        model: MembershipPlan,
        as: "plan",
        include: [{ model: PlanEntitlement, as: "entitlements" }],
      },
    ],
    order: [["startedAt", "DESC"], ["id", "DESC"]],
  });

  if (!activeSub || !activeSub.plan) {
    const { plan, entitlements } = await getFreePlanWithEntitlements();
    return {
      plan: serializePlan(plan, entitlements),
      subscription: null,
      isPremium: false,
      entitlements,
    };
  }

  const entitlements = normalizeEntitlements(activeSub.plan.entitlements ?? []);
  return {
    plan: serializePlan(activeSub.plan, entitlements),
    subscription: {
      subscriptionId: activeSub.publicId,
      status: activeSub.status,
      startedAt: activeSub.startedAt,
      expiresAt: activeSub.expiresAt,
      cancelledAt: activeSub.cancelledAt,
      source: activeSub.source,
    },
    isPremium: activeSub.plan.planCode !== "FREE",
    entitlements,
  };
}

async function getUserEntitlements(userId) {
  const membership = await getUserMembership(userId);
  return {
    planCode: membership.plan.planCode,
    isPremium: membership.isPremium,
    entitlements: membership.entitlements,
  };
}

async function hasFeatureAccess(userId, featureCode) {
  const { entitlements } = await getUserMembership(userId);
  const ent = entitlements.find((e) => e.featureCode === featureCode);
  return Boolean(ent?.isEnabled);
}

async function checkFeatureLimit(userId, featureCode) {
  const { entitlements } = await getUserMembership(userId);
  const ent = entitlements.find((e) => e.featureCode === featureCode);
  if (!ent || !ent.isEnabled) {
    return {
      featureCode,
      isEnabled: false,
      allowed: false,
      used: 0,
      limit: ent?.limitValue ?? 0,
      remaining: 0,
      limitPeriod: ent?.limitPeriod ?? "NONE",
    };
  }

  if (ent.limitValue === null || ent.limitPeriod === "NONE") {
    return {
      featureCode,
      isEnabled: true,
      allowed: true,
      used: 0,
      limit: null,
      remaining: null,
      limitPeriod: ent.limitPeriod,
    };
  }

  const window = getPeriodWindow(ent.limitPeriod);
  const usage = await MembershipUsage.findOne({
    where: {
      userId,
      featureCode,
      periodStart: window.periodStart,
    },
  });
  const used = usage ? Number(usage.usageCount) : 0;
  const remaining = Math.max(0, ent.limitValue - used);

  return {
    featureCode,
    isEnabled: true,
    allowed: used < ent.limitValue,
    used,
    limit: ent.limitValue,
    remaining,
    limitPeriod: ent.limitPeriod,
    periodStart: window.periodStart,
    periodEnd: window.periodEnd,
  };
}

async function consumeFeatureUsage(userId, featureCode) {
  const status = await checkFeatureLimit(userId, featureCode);
  if (!status.isEnabled) {
    throw AppError.forbidden(`Your current membership plan does not include ${featureCode}`, "FEATURE_NOT_ENTITLED");
  }
  if (status.limit === null || status.limitPeriod === "NONE") {
    return status;
  }

  return sequelize.transaction(async (transaction) => {
    await MembershipUsage.findOrCreate({
      where: {
        userId,
        featureCode,
        periodStart: status.periodStart,
      },
      defaults: {
        userId,
        featureCode,
        usageCount: 0,
        periodStart: status.periodStart,
        periodEnd: status.periodEnd,
      },
      transaction,
    });

    const [affected] = await MembershipUsage.update(
      { usageCount: sequelize.literal("usage_count + 1") },
      {
        where: {
          userId,
          featureCode,
          periodStart: status.periodStart,
          usageCount: { [Op.lt]: status.limit },
        },
        transaction,
      },
    );

    if (affected === 0) {
      throw AppError.forbidden(`Usage limit reached for ${featureCode}`, "FEATURE_LIMIT_EXCEEDED");
    }

    const updated = await MembershipUsage.findOne({
      where: { userId, featureCode, periodStart: status.periodStart },
      transaction,
    });
    const used = Number(updated.usageCount);
    return {
      featureCode,
      isEnabled: true,
      allowed: true,
      used,
      limit: status.limit,
      remaining: Math.max(0, status.limit - used),
      limitPeriod: status.limitPeriod,
      periodStart: status.periodStart,
      periodEnd: status.periodEnd,
    };
  });
}

async function getUserUsageSummary(userId) {
  const { entitlements } = await getUserMembership(userId);
  const limited = entitlements.filter((e) => e.limitValue !== null && e.limitPeriod !== "NONE");
  const usage = await Promise.all(limited.map((e) => checkFeatureLimit(userId, e.featureCode)));
  return { usage };
}

async function assignMembership(userId, planIdOrPublicId, options = {}) {
  const {
    durationDays,
    expiresAt,
    reason,
    adminUserId = null,
    source = "ADMIN",
    externalReference = null,
  } = options;

  const plan = await MembershipPlan.findOne({
    where:
      typeof planIdOrPublicId === "number" || /^\d+$/.test(String(planIdOrPublicId))
        ? { id: Number(planIdOrPublicId) }
        : { publicId: String(planIdOrPublicId) },
  });
  if (!plan) {
    throw AppError.notFound("Membership plan not found");
  }

  const now = new Date();
  let computedExpiresAt = null;
  if (expiresAt) {
    computedExpiresAt = new Date(expiresAt);
    if (Number.isNaN(computedExpiresAt.getTime()) || computedExpiresAt <= now) {
      throw AppError.unprocessable("Validation failed", [
        { field: "expiresAt", message: "expiresAt must be a valid future date" },
      ]);
    }
  } else if (durationDays != null) {
    computedExpiresAt = new Date(now.getTime() + Number(durationDays) * 86_400_000);
  } else if (plan.durationDays != null) {
    computedExpiresAt = new Date(now.getTime() + Number(plan.durationDays) * 86_400_000);
  }

  return sequelize.transaction(async (transaction) => {
    const previousActive = await MembershipSubscription.findAll({
      where: { userId, status: "ACTIVE" },
      transaction,
    });
    for (const prev of previousActive) {
      await prev.update({ status: "REVOKED" }, { transaction });
    }

    const created = await MembershipSubscription.create(
      {
        userId,
        planId: plan.id,
        status: "ACTIVE",
        startedAt: now,
        expiresAt: plan.planCode === "FREE" ? null : computedExpiresAt,
        source,
        externalReference,
      },
      { transaction },
    );

    await MembershipAuditLog.create(
      {
        userId,
        adminUserId,
        action: adminUserId ? "ADMIN_ASSIGNED_MEMBERSHIP" : "SYSTEM_ASSIGNED_MEMBERSHIP",
        oldValue: previousActive.length
          ? { subscriptionIds: previousActive.map((p) => p.publicId) }
          : null,
        newValue: {
          subscriptionId: created.publicId,
          planCode: plan.planCode,
          expiresAt: created.expiresAt,
          source,
        },
        reason: reason ?? null,
      },
      { transaction },
    );

    return created;
  });
}

async function cancelMembership(userId, reason = null) {
  const now = new Date();
  return sequelize.transaction(async (transaction) => {
    const active = await MembershipSubscription.findOne({
      where: {
        userId,
        status: "ACTIVE",
        [Op.or]: [{ expiresAt: null }, { expiresAt: { [Op.gt]: now } }],
      },
      include: [{ model: MembershipPlan, as: "plan" }],
      order: [["startedAt", "DESC"], ["id", "DESC"]],
      transaction,
    });

    if (!active || active.plan?.planCode === "FREE") {
      throw AppError.conflict("No active paid or cancellable membership found");
    }

    await active.update({ status: "CANCELLED", cancelledAt: now }, { transaction });
    await MembershipAuditLog.create(
      {
        userId,
        adminUserId: null,
        action: "USER_CANCELLED_MEMBERSHIP",
        oldValue: { subscriptionId: active.publicId, status: "ACTIVE" },
        newValue: { subscriptionId: active.publicId, status: "CANCELLED", cancelledAt: now },
        reason: reason ?? null,
      },
      { transaction },
    );

    return {
      subscriptionId: active.publicId,
      status: active.status,
      cancelledAt: active.cancelledAt,
    };
  });
}

async function expireMemberships() {
  const now = new Date();
  return sequelize.transaction(async (transaction) => {
    const overdue = await MembershipSubscription.findAll({
      where: {
        status: "ACTIVE",
        expiresAt: { [Op.lte]: now },
      },
      transaction,
    });

    for (const sub of overdue) {
      await sub.update({ status: "EXPIRED" }, { transaction });
      await MembershipAuditLog.create(
        {
          userId: sub.userId,
          adminUserId: null,
          action: "SYSTEM_EXPIRED_MEMBERSHIP",
          oldValue: { subscriptionId: sub.publicId, status: "ACTIVE" },
          newValue: { subscriptionId: sub.publicId, status: "EXPIRED" },
          reason: "Batch membership expiry check",
        },
        { transaction },
      );
    }

    return { expiredCount: overdue.length };
  });
}

module.exports = {
  serializePlan,
  normalizeEntitlements,
  getUserMembership,
  getUserEntitlements,
  hasFeatureAccess,
  checkFeatureLimit,
  consumeFeatureUsage,
  getUserUsageSummary,
  assignMembership,
  cancelMembership,
  expireMemberships,
};
