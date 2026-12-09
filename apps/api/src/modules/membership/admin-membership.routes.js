"use strict";
const { Router } = require("express");
const { requireAuth } = require("../../middlewares/auth.middleware.js");
const { requireRole } = require("../../middlewares/role.middleware.js");
const { validate } = require("../../middlewares/validate.middleware.js");
const controller = require("./admin-membership.controller.js");
const {
  assignMembershipBody,
  createPlanBody,
  listSubscriptionsQuery,
  planIdParams,
  revokeSubscriptionBody,
  subscriptionIdParams,
  updatePlanBody,
  updatePlanEntitlementsBody,
  updatePlanStatusBody,
  userIdParams,
} = require("./admin-membership.validator.js");

const adminMembershipRouter = Router();

adminMembershipRouter.use(requireAuth, requireRole("admin", "super_admin"));

adminMembershipRouter.get("/plans", controller.listPlans);
adminMembershipRouter.post("/plans", validate({ body: createPlanBody }), controller.createPlan);
adminMembershipRouter.get("/plans/:planId", validate({ params: planIdParams }), controller.getPlan);
adminMembershipRouter.put(
  "/plans/:planId",
  validate({ params: planIdParams, body: updatePlanBody }),
  controller.updatePlan,
);
adminMembershipRouter.patch(
  "/plans/:planId/status",
  validate({ params: planIdParams, body: updatePlanStatusBody }),
  controller.updatePlanStatus,
);
adminMembershipRouter.put(
  "/plans/:planId/entitlements",
  validate({ params: planIdParams, body: updatePlanEntitlementsBody }),
  controller.updatePlanEntitlements,
);

adminMembershipRouter.get(
  "/subscriptions",
  validate({ query: listSubscriptionsQuery }),
  controller.listSubscriptions,
);
adminMembershipRouter.get(
  "/subscriptions/:subscriptionId",
  validate({ params: subscriptionIdParams }),
  controller.getSubscription,
);
adminMembershipRouter.post(
  "/users/:userId/assign",
  validate({ params: userIdParams, body: assignMembershipBody }),
  controller.assignMembership,
);
adminMembershipRouter.patch(
  "/subscriptions/:subscriptionId/revoke",
  validate({ params: subscriptionIdParams, body: revokeSubscriptionBody }),
  controller.revokeSubscription,
);
adminMembershipRouter.post("/expire", controller.expireMemberships);

exports.adminMembershipRouter = adminMembershipRouter;
