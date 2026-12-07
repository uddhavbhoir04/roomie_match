import { Router } from "express";

import { authRouter } from "../modules/auth/auth.routes.js";
import { blocksRouter } from "../modules/blocks/blocks.routes.js";
import { chatRouter } from "../modules/chat/chat.routes.js";
import { discoveryRouter } from "../modules/discovery/discovery.routes.js";
import { healthRouter } from "../modules/health/health.routes.js";
import { lifestyleRouter } from "../modules/lifestyle/lifestyle.routes.js";
import { matchesRouter } from "../modules/matches/matches.routes.js";
import { notificationsRouter } from "../modules/notifications/notifications.routes.js";
import { profileRouter } from "../modules/profile/profile.routes.js";
import { savedProfilesRouter } from "../modules/saved-profiles/saved-profiles.routes.js";
import { usersRouter } from "../modules/users/users.routes.js";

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
v1Router.use("/discovery", discoveryRouter);
v1Router.use("/matches", matchesRouter);
v1Router.use("/saved-profiles", savedProfilesRouter);
v1Router.use("/blocks", blocksRouter);
v1Router.use("/chat", chatRouter);
v1Router.use("/notifications", notificationsRouter);
v1Router.use("/users", usersRouter);

apiRouter.use("/v1", v1Router);
