import type { RequestHandler } from "express";

import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

/**
 * CSRF defence for endpoints authenticated by the refresh-token cookie.
 * Browsers always send Origin on cross-site POSTs; reject any origin not on the allowlist.
 * Requests without Origin (curl, mobile apps, server-to-server) are allowed.
 */
export const requireAllowedOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.headers.origin;
  if (origin && !env.CORS_ORIGINS.includes(origin)) {
    throw AppError.forbidden("Request origin is not allowed", "ORIGIN_NOT_ALLOWED");
  }
  next();
};
