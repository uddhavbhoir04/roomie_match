import { Router } from "express";

import { requireAuth } from "../../middlewares/auth.middleware.js";
import { discoveryActionLimiter } from "../../middlewares/rate-limit.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as blocksController from "../blocks/blocks.controller.js";
import { userIdParams } from "../matching/matching.validators.js";
import * as reportsController from "../reports/reports.controller.js";
import { reportUserBody } from "../reports/reports.validator.js";

/**
 * User safety routes under /api/v1/users:
 * - GET    /blocked
 * - POST   /:userId/block
 * - DELETE /:userId/block
 * - POST   /:userId/report
 */
export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.get("/blocked", blocksController.listBlocks);
usersRouter.post("/:userId/block", discoveryActionLimiter, validate({ params: userIdParams }), blocksController.blockUser);
usersRouter.delete("/:userId/block", validate({ params: userIdParams }), blocksController.unblockUser);
usersRouter.post(
  "/:userId/report",
  discoveryActionLimiter,
  validate({ params: userIdParams, body: reportUserBody }),
  reportsController.reportUser,
);
