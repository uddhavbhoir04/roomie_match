"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.v1Router = exports.apiRouter = void 0;
const express_1 = require("express");
const auth_routes_js_1 = require("../modules/auth/auth.routes.js");
const blocks_routes_js_1 = require("../modules/blocks/blocks.routes.js");
const chat_routes_js_1 = require("../modules/chat/chat.routes.js");
const discovery_routes_js_1 = require("../modules/discovery/discovery.routes.js");
const health_routes_js_1 = require("../modules/health/health.routes.js");
const lifestyle_routes_js_1 = require("../modules/lifestyle/lifestyle.routes.js");
const matches_routes_js_1 = require("../modules/matches/matches.routes.js");
const notifications_routes_js_1 = require("../modules/notifications/notifications.routes.js");
const profile_routes_js_1 = require("../modules/profile/profile.routes.js");
const saved_profiles_routes_js_1 = require("../modules/saved-profiles/saved-profiles.routes.js");
const users_routes_js_1 = require("../modules/users/users.routes.js");
/**
 * Root API router, mounted at /api.
 * - /api/health is unversioned (Render / uptime checks).
 * - Product endpoints live under /api/v1.
 */
exports.apiRouter = (0, express_1.Router)();
exports.apiRouter.use("/health", health_routes_js_1.healthRouter);
exports.v1Router = (0, express_1.Router)();
exports.v1Router.use("/auth", auth_routes_js_1.authRouter);
exports.v1Router.use("/profile", profile_routes_js_1.profileRouter);
exports.v1Router.use("/lifestyle", lifestyle_routes_js_1.lifestyleRouter);
exports.v1Router.use("/discovery", discovery_routes_js_1.discoveryRouter);
exports.v1Router.use("/matches", matches_routes_js_1.matchesRouter);
exports.v1Router.use("/saved-profiles", saved_profiles_routes_js_1.savedProfilesRouter);
exports.v1Router.use("/blocks", blocks_routes_js_1.blocksRouter);
exports.v1Router.use("/chat", chat_routes_js_1.chatRouter);
exports.v1Router.use("/notifications", notifications_routes_js_1.notificationsRouter);
exports.v1Router.use("/users", users_routes_js_1.usersRouter);
exports.apiRouter.use("/v1", exports.v1Router);
