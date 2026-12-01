import { Router } from "express";

import { requireAuth } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./profile.controller.js";
import { createProfileSchema, updateProfileSchema } from "./profile.validator.js";

export const profileRouter = Router();

profileRouter.use(requireAuth);

profileRouter.post("/", validate({ body: createProfileSchema }), controller.createOrUpdateProfile);
profileRouter.get("/me", controller.getMyProfile);
profileRouter.put("/me", validate({ body: updateProfileSchema }), controller.updateMyProfile);
profileRouter.get("/completion", controller.getProfileCompletion);
