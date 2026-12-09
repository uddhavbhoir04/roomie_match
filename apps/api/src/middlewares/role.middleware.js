"use strict";
const { User } = require("../models/index.js");
const { AppError } = require("../utils/app-error.js");

/**
 * Server-side role-based authorization middleware.
 * Must run after `requireAuth`. Reads the user's current role directly from MySQL
 * (never from request bodies or client-supplied claims).
 */
function requireRole(...allowedRoles) {
  return async (req, _res, next) => {
    if (!req.auth?.userId) {
      throw AppError.unauthorized("Authentication required", "AUTH_TOKEN_MISSING");
    }

    const user = await User.findByPk(req.auth.userId, {
      attributes: ["id", "role", "accountStatus"],
    });
    if (!user) {
      throw AppError.unauthorized("Access token is invalid", "AUTH_TOKEN_INVALID");
    }
    if (user.accountStatus !== "active") {
      throw AppError.forbidden("This account is not active", "ACCOUNT_SUSPENDED");
    }
    if (!allowedRoles.includes(user.role)) {
      throw AppError.forbidden("You do not have permission to access this resource", "FORBIDDEN");
    }

    req.auth.role = user.role;
    next();
  };
}

exports.requireRole = requireRole;
