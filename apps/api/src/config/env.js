"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isTest = exports.isProduction = exports.env = void 0;
const zod_1 = require("zod");
const bool = (fallback) => zod_1.z
    .enum(["true", "false", "1", "0"])
    .default(fallback)
    .transform((v) => v === "true" || v === "1");
const envSchema = zod_1.z
    .object({
    NODE_ENV: zod_1.z.enum(["development", "test", "production"]).default("development"),
    PORT: zod_1.z.coerce.number().int().positive().default(4000),
    CORS_ORIGINS: zod_1.z
        .string()
        .default("http://localhost:3000")
        .transform((v) => v.split(",").map((o) => o.trim().replace(/\/+$/, "")).filter(Boolean)),
    LOG_LEVEL: zod_1.z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
    TRUST_PROXY: zod_1.z.coerce.number().int().min(0).default(1),
    // ---- Database ----
    DB_HOST: zod_1.z.string().min(1).default("127.0.0.1"),
    DB_PORT: zod_1.z.coerce.number().int().positive().default(3306),
    DB_NAME: zod_1.z.string().min(1).default("roomiematch"),
    DB_USER: zod_1.z.string().min(1).default("root"),
    DB_PASSWORD: zod_1.z.string().default(""),
    DB_POOL_MAX: zod_1.z.coerce.number().int().positive().default(10),
    DB_LOGGING: bool("false"),
    DB_SSL: bool("false"),
    /** Keep true in production. Set false only for local servers with self-signed certificates. */
    DB_SSL_REJECT_UNAUTHORIZED: bool("true"),
    /** Optional PEM CA certificate on one line with literal \n escapes (managed MySQL providers). */
    DB_SSL_CA: zod_1.z.string().optional(),
    // ---- Auth ----
    JWT_ACCESS_SECRET: zod_1.z
        .string({ error: "JWT_ACCESS_SECRET is required" })
        .min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
    ACCESS_TOKEN_TTL_SECONDS: zod_1.z.coerce.number().int().min(60).max(3600).default(900),
    REFRESH_TOKEN_TTL_DAYS: zod_1.z.coerce.number().int().min(1).max(90).default(30),
    BCRYPT_ROUNDS: zod_1.z.coerce.number().int().min(4).max(15).default(12),
    // ---- Cookies (refresh token) ----
    /** Defaults to true in production. Must be true when COOKIE_SAMESITE=none. */
    COOKIE_SECURE: zod_1.z.enum(["true", "false", "1", "0"]).optional(),
    /** Defaults to "none" in production (cross-site Vercel + Render) and "lax" in development/test. */
    COOKIE_SAMESITE: zod_1.z.enum(["lax", "strict", "none"]).optional(),
    COOKIE_DOMAIN: zod_1.z.string().optional(),
    // ---- Rate limiting (per 15-minute window) ----
    /** Failed logins allowed per IP + email. */
    LOGIN_RATE_LIMIT_MAX: zod_1.z.coerce.number().int().positive().default(5),
    /** All /auth requests allowed per IP. */
    AUTH_RATE_LIMIT_MAX: zod_1.z.coerce.number().int().positive().default(50),
    /** Like/pass, save and block actions allowed per user. */
    DISCOVERY_ACTION_RATE_LIMIT_MAX: zod_1.z.coerce.number().int().positive().default(300),
    /** Chat messages allowed per user per 1-minute window. */
    CHAT_MESSAGE_RATE_LIMIT_MAX: zod_1.z.coerce.number().int().positive().default(60),
    // ---- Matching ----
    /** Max candidates scored per discovery request (no Redis cache yet; see docs/MATCHING.md). */
    DISCOVERY_CANDIDATE_POOL: zod_1.z.coerce.number().int().min(10).max(5000).default(500),
    // ---- Email verification (free SMTP or dev-only logger fallback) ----
    APP_URL: zod_1.z.string().url().default("http://localhost:3000"),
    SMTP_HOST: zod_1.z.string().optional(),
    SMTP_PORT: zod_1.z.coerce.number().int().positive().default(587),
    SMTP_SECURE: bool("false"),
    SMTP_USER: zod_1.z.string().optional(),
    SMTP_PASS: zod_1.z.string().optional(),
    SMTP_FROM: zod_1.z.string().default("RoomieMatch <no-reply@roomiematch.local>"),
    EMAIL_VERIFICATION_TTL_HOURS: zod_1.z.coerce.number().int().min(1).max(168).default(24),
    EMAIL_VERIFICATION_RATE_LIMIT_MAX: zod_1.z.coerce.number().int().positive().default(5),
    // ---- Identity verification private storage ----
    VERIFICATION_STORAGE_DIR: zod_1.z.string().min(1).default("storage/verifications"),
    VERIFICATION_MAX_FILE_MB: zod_1.z.coerce.number().int().min(1).max(10).default(5),
    // ---- Property listing image storage (free local disk or optional Cloudinary) ----
    LISTING_STORAGE_DIR: zod_1.z.string().min(1).default("storage/listings"),
    LISTING_MAX_IMAGE_MB: zod_1.z.coerce.number().int().min(1).max(10).default(5),
    LISTING_MAX_IMAGES: zod_1.z.coerce.number().int().min(1).max(20).default(8),
    CLOUDINARY_URL: zod_1.z.string().optional(),
    // ---- Upstash Redis REST (optional, free-tier optimized) ----
    UPSTASH_REDIS_REST_URL: zod_1.z.string().url().optional().or(zod_1.z.literal("")),
    UPSTASH_REDIS_REST_TOKEN: zod_1.z.string().optional(),
    REDIS_ENABLED: bool("false"),
    REDIS_KEY_PREFIX: zod_1.z.string().default("roomiematch:"),
})
    .transform((e) => {
    const origins = new Set(e.CORS_ORIGINS);
    if (e.APP_URL) {
        try {
            origins.add(new URL(e.APP_URL).origin);
        }
        catch {
            // ignore invalid APP_URL
        }
    }
    if (e.NODE_ENV === "production") {
        origins.add("https://roomie-match-o35o.onrender.com");
        origins.add("https://flatbuddy-16s7.onrender.com");
    }
    return {
        ...e,
        CORS_ORIGINS: [...origins],
        COOKIE_SECURE: e.COOKIE_SECURE === undefined ? e.NODE_ENV === "production" : e.COOKIE_SECURE === "true" || e.COOKIE_SECURE === "1",
        COOKIE_SAMESITE: e.COOKIE_SAMESITE ?? (e.NODE_ENV === "production" ? "none" : "lax"),
    };
})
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
    console.error("Invalid environment configuration:\n" + zod_1.z.prettifyError(parsed.error));
    process.exit(1);
}
exports.env = parsed.data;
exports.isProduction = exports.env.NODE_ENV === "production";
exports.isTest = exports.env.NODE_ENV === "test";
