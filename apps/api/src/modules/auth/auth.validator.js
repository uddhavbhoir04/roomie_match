"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyEmailSchema = exports.loginSchema = exports.registerSchema = void 0;
const zod_1 = require("zod");
const phone_js_1 = require("../../utils/phone.js");
const email = zod_1.z
    .string({ error: "Email is required" })
    .trim()
    .toLowerCase()
    .max(254, "Email is too long")
    .pipe(zod_1.z.email("Enter a valid email address"));
/** bcrypt only uses the first 72 bytes, so longer passwords are rejected rather than silently truncated. */
const newPassword = zod_1.z
    .string({ error: "Password is required" })
    .min(8, "Password must be at least 8 characters")
    .refine((p) => Buffer.byteLength(p, "utf8") <= 72, "Password must be at most 72 bytes")
    .refine((p) => /\p{L}/u.test(p) && /\d/.test(p), "Password must contain at least one letter and one number");
exports.registerSchema = zod_1.z.strictObject({
    fullName: zod_1.z
        .string({ error: "Full name is required" })
        .trim()
        .min(2, "Full name must be at least 2 characters")
        .max(100, "Full name must be at most 100 characters")
        .regex(/^\p{L}[\p{L}\p{M} .'-]*$/u, "Full name can contain letters, spaces, dots, apostrophes and hyphens"),
    email,
    phone: zod_1.z
        .string()
        .max(20, "Enter a valid 10-digit Indian mobile number")
        .transform((value, ctx) => {
        const normalized = (0, phone_js_1.normalizeIndianMobile)(value);
        if (!normalized) {
            ctx.addIssue({ code: "custom", message: "Enter a valid 10-digit Indian mobile number" });
            return zod_1.z.NEVER;
        }
        return normalized;
    })
        .nullish()
        .transform((v) => v ?? null),
    password: newPassword,
});
exports.loginSchema = zod_1.z.strictObject({
    email,
    password: zod_1.z.string({ error: "Password is required" }).min(1, "Password is required").max(128, "Password is too long"),
});
exports.verifyEmailSchema = zod_1.z.strictObject({
    token: zod_1.z.string({ error: "Verification token is required" }).trim().min(10, "Invalid verification token").max(512),
});
