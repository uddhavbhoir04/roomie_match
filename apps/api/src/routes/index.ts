import { Router } from "express";

import { healthRouter } from "../modules/health/health.routes.js";

/**
 * Root API router, mounted at /api.
 * - /api/health is unversioned (used by Render / uptime checks).
 * - Feature modules (auth, profiles, matching, chat…) mount under /api/v1 from Phase 2.
 */
export const apiRouter = Router();

apiRouter.use("/health", healthRouter);

export const v1Router = Router();
apiRouter.use("/v1", v1Router);
