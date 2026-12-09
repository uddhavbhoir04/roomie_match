"use strict";
const { MembershipPlan, PlanEntitlement } = require("../../models/index.js");
const { getOrSetJson } = require("../../services/redisCache.service.js");
const { sendSuccess } = require("../../utils/api-response.js");
const { membershipActivePlansKey } = require("../../utils/redisKeys.js");
const membershipService = require("./membership.service.js");

const ACTIVE_PLANS_TTL_SECONDS = 300;

exports.listActivePlans = async (_req, res) => {
  const { value: plans } = await getOrSetJson(
    membershipActivePlansKey(),
    ACTIVE_PLANS_TTL_SECONDS,
    async () => {
      const rows = await MembershipPlan.findAll({
        where: { isActive: true },
        include: [{ model: PlanEntitlement, as: "entitlements" }],
        order: [["displayOrder", "ASC"], ["id", "ASC"]],
      });
      return rows.map((p) =>
        membershipService.serializePlan(
          p,
          membershipService.normalizeEntitlements(p.entitlements ?? []),
        ),
      );
    },
  );
  sendSuccess(res, {
    message: "Membership plans fetched successfully",
    data: { plans },
  });
};

exports.getMyMembership = async (req, res) => {
  const data = await membershipService.getUserMembership(req.auth.userId);
  sendSuccess(res, { message: "Membership fetched successfully", data });
};

exports.getMyEntitlements = async (req, res) => {
  const data = await membershipService.getUserEntitlements(req.auth.userId);
  sendSuccess(res, { message: "Entitlements fetched successfully", data });
};

exports.getMyUsage = async (req, res) => {
  const data = await membershipService.getUserUsageSummary(req.auth.userId);
  sendSuccess(res, { message: "Membership usage fetched successfully", data });
};

exports.cancelMyMembership = async (req, res) => {
  const data = await membershipService.cancelMembership(req.auth.userId, req.body?.reason ?? null);
  sendSuccess(res, { message: "Membership cancelled successfully", data });
};
