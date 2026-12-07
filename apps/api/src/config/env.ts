import { z } from "zod";

const bool = (fallback: "true" | "false") =>
  z
    .enum(["true", "false", "1", "0"])
    .default(fallback)
    .transform((v) => v === "true" || v === "1");

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(4000),
    CORS_ORIGINS: z
      .string()
      .default("http://localhost:3000")
      .transform((v) => v.split(",").map((o) => o.trim()).filter(Boolean)),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
    TRUST_PROXY: z.coerce.number().int().min(0).default(1),

    // ---- Database ----
    DB_HOST: z.string().min(1).default("127.0.0.1"),
    DB_PORT: z.coerce.number().int().positive().default(3306),
    DB_NAME: z.string().min(1).default("roomiematch"),
    DB_USER: z.string().min(1).default("root"),
    DB_PASSWORD: z.string().default(""),
    DB_POOL_MAX: z.coerce.number().int().positive().default(10),
    DB_LOGGING: bool("false"),
    DB_SSL: bool("false"),
    /** Keep true in production. Set false only for local servers with self-signed certificates. */
    DB_SSL_REJECT_UNAUTHORIZED: bool("true"),
    /** Optional PEM CA certificate on one line with literal \n escapes (managed MySQL providers). */
    DB_SSL_CA: z.string().optional(),

    // ---- Auth ----
    JWT_ACCESS_SECRET: z
      .string({ error: "JWT_ACCESS_SECRET is required" })
      .min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
    ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(30),
    BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),

    // ---- Cookies (refresh token) ----
    /** Defaults to true in production. Must be true when COOKIE_SAMESITE=none. */
    COOKIE_SECURE: z.enum(["true", "false", "1", "0"]).optional(),
    /** Defaults to "none" in production (cross-site Vercel + Render) and "lax" in development/test. */
    COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).optional(),
    COOKIE_DOMAIN: z.string().optional(),

    // ---- Rate limiting (per 15-minute window) ----
    /** Failed logins allowed per IP + email. */
    LOGIN_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(5),
    /** All /auth requests allowed per IP. */
    AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(50),
    /** Like/pass, save and block actions allowed per user. */
    DISCOVERY_ACTION_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
    /** Chat messages allowed per user per 1-minute window. */
    CHAT_MESSAGE_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(60),

    // ---- Matching ----
    /** Max candidates scored per discovery request (no Redis cache yet; see docs/MATCHING.md). */
    DISCOVERY_CANDIDATE_POOL: z.coerce.number().int().min(10).max(5000).default(500),
  })
  .transform((e) => ({
    ...e,
    COOKIE_SECURE:
      e.COOKIE_SECURE === undefined ? e.NODE_ENV === "production" : e.COOKIE_SECURE === "true" || e.COOKIE_SECURE === "1",
    COOKIE_SAMESITE: e.COOKIE_SAMESITE ?? (e.NODE_ENV === "production" ? "none" : "lax"),
  }))
  .refine((e) => e.COOKIE_SAMESITE !== "none" || e.COOKIE_SECURE, {
    message: "COOKIE_SAMESITE=none requires COOKIE_SECURE=true",
    path: ["COOKIE_SECURE"],
  })
  .refine((e) => e.NODE_ENV !== "production" || e.BCRYPT_ROUNDS >= 10, {
    message: "BCRYPT_ROUNDS must be at least 10 in production",
    path: ["BCRYPT_ROUNDS"],
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Logger depends on env, so fail loudly with stderr before anything else starts.
  // eslint-disable-next-line no-console
  console.error("Invalid environment configuration:\n" + z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === "production";
export const isTest = env.NODE_ENV === "test";
