import { Router } from "express";

import { requireAuth } from "../../middlewares/auth.middleware.js";
import { requireAllowedOrigin } from "../../middlewares/origin-check.middleware.js";
import { authRateLimiter, loginRateLimiter } from "../../middlewares/rate-limit.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./auth.controller.js";
import { loginSchema, registerSchema } from "./auth.validator.js";

export const authRouter = Router();

authRouter.use(authRateLimiter);

authRouter.post("/register", validate({ body: registerSchema }), controller.register);
authRouter.post("/login", loginRateLimiter, validate({ body: loginSchema }), controller.login);
authRouter.post("/refresh", requireAllowedOrigin, controller.refresh);
authRouter.post("/logout", requireAllowedOrigin, controller.logout);
authRouter.get("/me", requireAuth, controller.me);
