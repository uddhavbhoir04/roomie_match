import type { Request, RequestHandler, Response } from "express";

import { env } from "../../config/env.js";
import { sendSuccess } from "../../utils/api-response.js";
import { clearRefreshCookie, REFRESH_COOKIE_NAME, setRefreshCookie } from "./auth.cookies.js";
import * as authService from "./auth.service.js";

const clientMeta = (req: Request) => ({ ip: req.ip, userAgent: req.get("user-agent") });

const readRefreshCookie = (req: Request): string | undefined => {
  const value: unknown = req.cookies?.[REFRESH_COOKIE_NAME];
  return typeof value === "string" && value.length > 0 && value.length <= 128 ? value : undefined;
};

function respondWithSession(res: Response, status: number, message: string, result: authService.AuthResult) {
  const { refreshToken, ...session } = result;
  setRefreshCookie(res, refreshToken);
  res.setHeader("Cache-Control", "no-store");
  sendSuccess(res, { status, message, data: session });
}

export const register: RequestHandler = async (req, res) => {
  const result = await authService.register(req.body, clientMeta(req));
  respondWithSession(res, 201, "Account created successfully", result);
};

export const login: RequestHandler = async (req, res) => {
  const result = await authService.login(req.body, clientMeta(req));
  respondWithSession(res, 200, "Logged in successfully", result);
};

export const refresh: RequestHandler = async (req, res) => {
  try {
    const result = await authService.refresh(readRefreshCookie(req), clientMeta(req));
    respondWithSession(res, 200, "Session refreshed", result);
  } catch (error) {
    clearRefreshCookie(res);
    throw error;
  }
};

export const me: RequestHandler = async (req, res) => {
  const user = await authService.getMe(req.auth!.userId);
  sendSuccess(res, { message: "Authenticated user fetched successfully", data: { user } });
};

export const logout: RequestHandler = async (req, res) => {
  const { sessionRevoked } = await authService.logout(readRefreshCookie(req));
  clearRefreshCookie(res);
  sendSuccess(res, {
    message: "Logged out successfully",
    data: {
      sessionRevoked,
      // Stateless JWTs cannot be revoked server-side; be explicit about it.
      note: `The refresh session has been revoked. Any access token already issued remains valid until it expires (at most ${Math.round(env.ACCESS_TOKEN_TTL_SECONDS / 60)} minutes); discard it on the client.`,
    },
  });
};
