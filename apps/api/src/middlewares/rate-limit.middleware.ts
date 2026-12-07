import type { Request } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";

import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

const WINDOW_MS = 15 * 60 * 1000;

const tooMany = (message: string) => (_req: Request, _res: unknown, next: (err: unknown) => void) =>
  next(new AppError(429, "RATE_LIMITED", message));

/**
 * In-memory stores: correct for a single API instance.
 * Move to a Redis store (rate-limit-redis) before running multiple instances.
 */

/** All /auth requests, per IP. */
export const authRateLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: tooMany("Too many requests. Please try again later."),
});

/** Like/pass, save and block actions, per authenticated user. Mount after requireAuth. */
export const discoveryActionLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: env.DISCOVERY_ACTION_RATE_LIMIT_MAX,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => `user:${req.auth?.userId ?? ipKeyGenerator(req.ip ?? "unknown")}`,
  handler: tooMany("You're going a little fast. Please try again in a few minutes."),
});

/** Failed logins, per IP + email. Successful logins don't count. */
export const loginRateLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: env.LOGIN_RATE_LIMIT_MAX,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase().slice(0, 254) : "";
    return `${ipKeyGenerator(req.ip ?? "unknown")}:${email}`;
  },
  handler: tooMany("Too many failed login attempts. Please try again in 15 minutes."),
});

const CHAT_WINDOW_MS = 60 * 1000;

/** Chat message sends per authenticated user per 1-minute window. Mount after requireAuth. */
export const chatMessageLimiter = rateLimit({
  windowMs: CHAT_WINDOW_MS,
  limit: env.CHAT_MESSAGE_RATE_LIMIT_MAX,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => `chat:${req.auth?.userId ?? ipKeyGenerator(req.ip ?? "unknown")}`,
  handler: tooMany("You are sending messages too quickly. Please slow down."),
});

/** Lightweight per-user sliding-window limiter for Socket.IO `message:send` events. */
const socketMessageBuckets = new Map<number, { count: number; resetAt: number }>();

export function allowSocketMessage(userId: number): boolean {
  const now = Date.now();
  const bucket = socketMessageBuckets.get(userId);
  if (!bucket || now >= bucket.resetAt) {
    socketMessageBuckets.set(userId, { count: 1, resetAt: now + CHAT_WINDOW_MS });
    return true;
  }
  if (bucket.count >= env.CHAT_MESSAGE_RATE_LIMIT_MAX) {
    return false;
  }
  bucket.count += 1;
  return true;
}
