import { Router } from "express";

import { requireAuth } from "../../middlewares/auth.middleware.js";
import { discoveryActionLimiter } from "../../middlewares/rate-limit.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { userIdParams } from "../matching/matching.validators.js";
import * as controller from "./discovery.controller.js";
import { discoveryActionSchema, discoveryQuerySchema } from "./discovery.validator.js";

export const discoveryRouter = Router();

discoveryRouter.use(requireAuth);

discoveryRouter.get("/", validate({ query: discoveryQuerySchema }), controller.getDiscovery);
discoveryRouter.get("/stats", controller.getStats);
discoveryRouter.get("/profiles/:userId", validate({ params: userIdParams }), controller.getDiscoveryProfile);
discoveryRouter.post("/action", discoveryActionLimiter, validate({ body: discoveryActionSchema }), controller.postAction);
