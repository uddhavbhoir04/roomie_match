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
const verification_routes_js_1 = require("../modules/verification/verification.routes.js");
const admin_routes_js_1 = require("../modules/admin/admin.routes.js");
const safety_routes_js_1 = require("../modules/safety/safety.routes.js");
const listings_routes_js_1 = require("../modules/listings/listings.routes.js");
const saved_listings_routes_js_1 = require("../modules/saved-listings/saved-listings.routes.js");
const recommendations_routes_js_1 = require("../modules/recommendations/recommendations.routes.js");
const assisted_matching_routes_js_1 = require("../modules/assisted-matching/assisted-matching.routes.js");
const membership_routes_js_1 = require("../modules/membership/membership.routes.js");
const admin_membership_routes_js_1 = require("../modules/membership/admin-membership.routes.js");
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
exports.v1Router.use("/verification", verification_routes_js_1.verificationRouter);
exports.v1Router.use("/admin", admin_routes_js_1.adminRouter);
exports.v1Router.use("/safety", safety_routes_js_1.safetyRouter);
exports.v1Router.use("/listings", listings_routes_js_1.listingsRouter);
exports.v1Router.use("/saved-listings", saved_listings_routes_js_1.savedListingsRouter);
exports.v1Router.use("/recommendations", recommendations_routes_js_1.recommendationsRouter);
exports.v1Router.use("/assisted-matching", assisted_matching_routes_js_1.assistedMatchingRouter);
exports.v1Router.use("/membership", membership_routes_js_1.membershipRouter);
exports.v1Router.use("/admin/membership", admin_membership_routes_js_1.adminMembershipRouter);
exports.apiRouter.use("/v1", exports.v1Router);
