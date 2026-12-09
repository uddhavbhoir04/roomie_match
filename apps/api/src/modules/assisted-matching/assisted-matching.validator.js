"use strict";
const { z } = require("zod");

exports.createAssistedRequestBody = z
  .object({
    preferredCity: z.string().trim().min(2).max(40).optional().nullable(),
    preferredLocalities: z.array(z.string().trim().min(1).max(60)).max(10).optional().nullable(),
    budgetMin: z.coerce.number().int().min(0).optional().nullable(),
    budgetMax: z.coerce.number().int().min(0).optional().nullable(),
    moveInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
    notes: z.string().trim().max(1000).optional().nullable(),
  })
  .refine(
    (d) => d.budgetMin == null || d.budgetMax == null || d.budgetMin <= d.budgetMax,
    { message: "budgetMin cannot exceed budgetMax", path: ["budgetMin"] },
  );

exports.listMyAssistedRequestsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

exports.requestIdParams = z.object({
  requestId: z.string().uuid("Invalid requestId"),
});

exports.respondAssistedRequestBody = z.object({
  decision: z.enum(["ACCEPTED", "DECLINED"]),
});
