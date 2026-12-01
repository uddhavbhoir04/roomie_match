import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import { AppError } from "./app-error.js";

const ISSUER = "roomiematch-api";
const AUDIENCE = "roomiematch-app";
const ALGORITHM = "HS256" as const;

export interface AccessTokenClaims {
  /** User public_id (UUID). Internal numeric IDs never leave the server. */
  sub: string;
  typ: "access";
}

export function signAccessToken(publicId: string): { token: string; expiresIn: number } {
  const token = jwt.sign({ typ: "access" }, env.JWT_ACCESS_SECRET, {
    algorithm: ALGORITHM,
    subject: publicId,
    issuer: ISSUER,
    audience: AUDIENCE,
    expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
  });
  return { token, expiresIn: env.ACCESS_TOKEN_TTL_SECONDS };
}

/** Verifies signature, algorithm, issuer, audience and expiry. Throws AppError(401) on failure. */
export function verifyAccessToken(token: string): AccessTokenClaims {
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: [ALGORITHM],
      issuer: ISSUER,
      audience: AUDIENCE,
    });
    if (typeof payload !== "object" || payload.typ !== "access" || typeof payload.sub !== "string") {
      throw new jwt.JsonWebTokenError("Unexpected token payload");
    }
    return { sub: payload.sub, typ: "access" };
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw AppError.unauthorized("Access token has expired", "AUTH_TOKEN_EXPIRED");
    }
    throw AppError.unauthorized("Access token is invalid", "AUTH_TOKEN_INVALID");
  }
}

/** Exposed for tests only (e.g. minting an already-expired token). */
export const jwtSettings = { ISSUER, AUDIENCE, ALGORITHM } as const;
