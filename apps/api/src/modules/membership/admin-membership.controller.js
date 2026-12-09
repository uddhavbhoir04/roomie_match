"use strict";
const { sendSuccess } = require("../../utils/api-response.js");
const adminMembershipService = require("./admin-membership.service.js");
const membershipService = require("./membership.service.js");

exports.listPlans = async (_req, res) => {
  const data = await adminMembershipService.listAllPlans();
  sendSuccess(res, { message: "All membership plans fetched successfully", data });
};

exports.createPlan = async (req, res) => {
  const data = await adminMembershipService.createPlan(req.auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: "Membership plan created", data });
};

exports.getPlan = async (req, res) => {
  const data = await adminMembershipService.getPlanByPublicId(String(req.params.planId));
  sendSuccess(res, { message: "Membership plan fetched successfully", data });
};

exports.updatePlan = async (req, res) => {
  const data = await adminMembershipService.updatePlan(
    req.auth.userId,
    String(req.params.planId),
    req.body,
  );
  sendSuccess(res, { message: "Membership plan updated", data });
};

exports.updatePlanStatus = async (req, res) => {
  const data = await adminMembershipService.updatePlanStatus(
    req.auth.userId,
    String(req.params.planId),
    req.body.isActive,
  );
  sendSuccess(res, { message: "Membership plan status updated", data });
};

exports.updatePlanEntitlements = async (req, res) => {
  const data = await adminMembershipService.updatePlanEntitlements(
    req.auth.userId,
    String(req.params.planId),
    req.body.entitlements,
  );
  sendSuccess(res, { message: "Plan entitlements updated", data });
};

exports.listSubscriptions = async (req, res) => {
  const data = await adminMembershipService.listSubscriptions(req.validatedQuery);
  sendSuccess(res, { message: "Subscriptions fetched successfully", data });
};

exports.getSubscription = async (req, res) => {
  const data = await adminMembershipService.getSubscription(String(req.params.subscriptionId));
  sendSuccess(res, { message: "Subscription fetched successfully", data });
};

exports.assignMembership = async (req, res) => {
  const data = await adminMembershipService.assignUserMembership(
    req.auth.userId,
    String(req.params.userId),
    req.body,
  );
  sendSuccess(res, { statusCode: 201, message: "Membership assigned", data });
};

exports.revokeSubscription = async (req, res) => {
  const data = await adminMembershipService.revokeSubscription(
    req.auth.userId,
    String(req.params.subscriptionId),
    req.body.reason,
  );
  sendSuccess(res, { message: "Subscription revoked", data });
};

exports.expireMemberships = async (_req, res) => {
  const data = await membershipService.expireMemberships();
  sendSuccess(res, { message: "Membership expiry processing completed", data });
};
