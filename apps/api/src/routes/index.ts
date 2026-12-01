import { Router } from "express";

import { authRouter } from "../modules/auth/auth.routes.js";
import { healthRouter } from "../modules/health/health.routes.js";
import { lifestyleRouter } from "../modules/lifestyle/lifestyle.routes.js";
import { profileRouter } from "../modules/profile/profile.routes.js";

/**
 * Root API router, mounted at /api.
 * - /api/health is unversioned (Render / uptime checks).
 * - Product endpoints live under /api/v1.
 */
export const apiRouter = Router();

apiRouter.use("/health", healthRouter);

export const v1Router = Router();
v1Router.use("/auth", authRouter);
v1Router.use("/profile", profileRouter);
v1Router.use("/lifestyle", lifestyleRouter);

apiRouter.use("/v1", v1Router);
