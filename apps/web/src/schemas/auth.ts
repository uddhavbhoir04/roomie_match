import { z } from "zod";

import { normalizeIndianMobile, passwordByteLength } from "@/lib/validation";

const email = z
  .string()
  .trim()
  .min(1, "Enter your email address")
  .max(254, "Email is too long")
  .pipe(z.email("Enter a valid email address"));

export const registerFormSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Enter your full name")
      .max(100, "Name must be at most 100 characters")
      .regex(/^\p{L}[\p{L}\p{M} .'-]*$/u, "Use letters, spaces, dots, apostrophes or hyphens"),
    email,
    phone: z
      .string()
      .trim()
      .refine((v) => v === "" || normalizeIndianMobile(v) !== null, "Enter a valid 10-digit Indian mobile number"),
    password: z
      .string()
      .min(8, "Use at least 8 characters")
      .refine((p) => passwordByteLength(p) <= 72, "Password is too long (max 72 bytes)")
      .refine((p) => /\p{L}/u.test(p) && /\d/.test(p), "Include at least one letter and one number"),
    confirmPassword: z.string().min(1, "Confirm your password"),
    acceptTerms: z.boolean().refine((v) => v, "Please accept the Terms and Privacy Policy"),
  })
  .refine((d) => d.password === d.confirmPassword, { message: "Passwords don't match", path: ["confirmPassword"] });

export const loginFormSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(128, "Password is too long"),
});

export type RegisterFormValues = z.infer<typeof registerFormSchema>;
export type LoginFormValues = z.infer<typeof loginFormSchema>;
