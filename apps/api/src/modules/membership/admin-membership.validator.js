"use strict";
const { z } = require("zod");
const {
  BILLING_INTERVALS,
  FEATURE_CODES,
  LIMIT_PERIODS,
  SUBSCRIPTION_STATUSES,
} = require("../../constants/membership.js");

exports.planIdParams = z.object({
  planId: z.string().uuid("Invalid planId"),
});

exports.subscriptionIdParams = z.object({
  subscriptionId: z.string().uuid("Invalid subscriptionId"),
});

exports.userIdParams = z.object({
  userId: z.string().uuid("Invalid userId"),
});

exports.createPlanBody = z.strictObject({
  planCode: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .transform((s) => s.toUpperCase().replace(/\s+/g, "_")),
  planName: z.string().trim().min(2).max(80),
  description: z.string().trim().max(2000).nullish(),
  billingInterval: z.enum(BILLING_INTERVALS).default("MONTHLY"),
  priceAmount: z.coerce.number().min(0).default(0),
  currency: z.string().trim().length(3).transform((s) => s.toUpperCase()).default("INR"),
  durationDays: z.coerce.number().int().min(1).max(3650).nullish(),
  isActive: z.boolean().default(false),
  displayOrder: z.coerce.number().int().min(0).default(0),
});

exports.updatePlanBody = z.strictObject({
  planName: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(2000).nullish(),
  billingInterval: z.enum(BILLING_INTERVALS).optional(),
  priceAmount: z.coerce.number().min(0).optional(),
  currency: z.string().trim().length(3).transform((s) => s.toUpperCase()).optional(),
  durationDays: z.coerce.number().int().min(1).max(3650).nullish(),
  isActive: z.boolean().optional(),
  displayOrder: z.coerce.number().int().min(0).optional(),
});

exports.updatePlanStatusBody = z.strictObject({
  isActive: z.boolean(),
});

exports.updatePlanEntitlementsBody = z.strictObject({
  entitlements: z
    .array(
      z.strictObject({
        featureCode: z.enum(FEATURE_CODES),
        isEnabled: z.boolean(),
        limitValue: z.coerce.number().int().min(0).nullish(),
        limitPeriod: z.enum(LIMIT_PERIODS).default("NONE"),
        configuration: z.record(z.string(), z.unknown()).nullish(),
      }),
    )
    .min(1),
});

exports.listSubscriptionsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(SUBSCRIPTION_STATUSES).optional(),
  planCode: z.string().trim().max(40).optional(),
});

exports.assignMembershipBody = z
  .strictObject({
    planId: z.string().uuid("Invalid planId"),
    durationDays: z.coerce.number().int().min(1).max(3650).optional(),
    expiresAt: z.string().datetime().optional(),
    reason: z.string().trim().min(3).max(500),
  })
  .refine((d) => !(d.durationDays && d.expiresAt), {
    message: "Provide either durationDays or expiresAt, not both",
    path: ["expiresAt"],
  });

exports.revokeSubscriptionBody = z.strictObject({
  reason: z.string().trim().min(3).max(500),
});
