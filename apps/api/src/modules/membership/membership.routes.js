"use strict";
const { Router } = require("express");
const { requireAuth } = require("../../middlewares/auth.middleware.js");
const { validate } = require("../../middlewares/validate.middleware.js");
const controller = require("./membership.controller.js");
const { cancelMembershipBody } = require("./membership.validator.js");

const membershipRouter = Router();

membershipRouter.get("/plans", controller.listActivePlans);
membershipRouter.get("/me", requireAuth, controller.getMyMembership);
membershipRouter.get("/entitlements", requireAuth, controller.getMyEntitlements);
membershipRouter.get("/usage", requireAuth, controller.getMyUsage);
membershipRouter.post(
  "/cancel",
  requireAuth,
  validate({ body: cancelMembershipBody }),
  controller.cancelMyMembership,
);

exports.membershipRouter = membershipRouter;
