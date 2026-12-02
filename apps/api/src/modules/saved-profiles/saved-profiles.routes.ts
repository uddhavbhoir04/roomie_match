import { Router } from "express";
import { z } from "zod";

import { requireAuth } from "../../middlewares/auth.middleware.js";
import { discoveryActionLimiter } from "../../middlewares/rate-limit.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { paginationQuery } from "../../utils/pagination.js";
import { userIdParams } from "../matching/matching.validators.js";
import * as controller from "./saved-profiles.controller.js";

export const savedProfilesRouter = Router();

savedProfilesRouter.use(requireAuth);

savedProfilesRouter.get("/", validate({ query: z.object(paginationQuery) }), controller.listSaved);
savedProfilesRouter.post("/:userId", discoveryActionLimiter, validate({ params: userIdParams }), controller.saveProfile);
savedProfilesRouter.delete("/:userId", validate({ params: userIdParams }), controller.removeSaved);
