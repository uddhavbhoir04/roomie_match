import type { RequestHandler } from "express";

import { User } from "../models/index.js";
import { AppError } from "../utils/app-error.js";
import { verifyAccessToken } from "../utils/jwt.js";

/**
 * Requires a valid `Authorization: Bearer <access token>`.
 * Verifies signature/expiry, then confirms the account still exists and is active,
 * so suspended or deleted users lose access immediately rather than at token expiry.
 */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header) {
    throw AppError.unauthorized("Authentication required", "AUTH_TOKEN_MISSING");
  }

  const [scheme, token, ...rest] = header.trim().split(/\s+/);
  if (scheme?.toLowerCase() !== "bearer" || !token || rest.length) {
    throw AppError.unauthorized("Authorization header must be: Bearer <token>", "AUTH_TOKEN_INVALID");
  }

  const claims = verifyAccessToken(token);

  const user = await User.findOne({
    where: { publicId: claims.sub },
    attributes: ["id", "publicId", "accountStatus"],
  });
  if (!user) {
    throw AppError.unauthorized("Access token is invalid", "AUTH_TOKEN_INVALID");
  }
  if (user.accountStatus !== "active") {
    throw AppError.forbidden("This account is not active", "ACCOUNT_SUSPENDED");
  }

  req.auth = { userId: user.id, publicId: user.publicId };
  next();
};
