import { z } from "zod";

import { normalizeIndianMobile } from "../../utils/phone.js";

const email = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .max(254, "Email is too long")
  .pipe(z.email("Enter a valid email address"));

/** bcrypt only uses the first 72 bytes, so longer passwords are rejected rather than silently truncated. */
const newPassword = z
  .string({ error: "Password is required" })
  .min(8, "Password must be at least 8 characters")
  .refine((p) => Buffer.byteLength(p, "utf8") <= 72, "Password must be at most 72 bytes")
  .refine((p) => /\p{L}/u.test(p) && /\d/.test(p), "Password must contain at least one letter and one number");

export const registerSchema = z.strictObject({
  fullName: z
    .string({ error: "Full name is required" })
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must be at most 100 characters")
    .regex(/^\p{L}[\p{L}\p{M} .'-]*$/u, "Full name can contain letters, spaces, dots, apostrophes and hyphens"),
  email,
  phone: z
    .string()
    .max(20, "Enter a valid 10-digit Indian mobile number")
    .transform((value, ctx) => {
      const normalized = normalizeIndianMobile(value);
      if (!normalized) {
        ctx.addIssue({ code: "custom", message: "Enter a valid 10-digit Indian mobile number" });
        return z.NEVER;
      }
      return normalized;
    })
    .nullish()
    .transform((v) => v ?? null),
  password: newPassword,
});

export const loginSchema = z.strictObject({
  email,
  password: z.string({ error: "Password is required" }).min(1, "Password is required").max(128, "Password is too long"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
