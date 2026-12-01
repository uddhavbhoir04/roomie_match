import { Router } from "express";

import { requireAuth } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./lifestyle.controller.js";
import { createLifestyleSchema, savePreferencesSchema, updateLifestyleSchema } from "./lifestyle.validator.js";

export const lifestyleRouter = Router();

lifestyleRouter.use(requireAuth);

lifestyleRouter.post("/", validate({ body: createLifestyleSchema }), controller.createOrReplaceLifestyle);
lifestyleRouter.get("/me", controller.getMyLifestyle);
lifestyleRouter.put("/me", validate({ body: updateLifestyleSchema }), controller.updateMyLifestyle);
lifestyleRouter.post("/preferences", validate({ body: savePreferencesSchema }), controller.savePreferences);
lifestyleRouter.get("/preferences", controller.getPreferences);
