"use strict";
const { z } = require("zod");
const { RECOMMENDATION_FEEDBACK_VALUES } = require("../../models/recommendation-feedback.js");

exports.recommendationsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  minCompatibility: z.coerce.number().int().min(0).max(100).optional(),
  city: z.string().trim().min(1).max(40).optional(),
  locality: z.string().trim().min(1).max(60).optional(),
  minBudget: z.coerce.number().int().min(0).optional(),
  maxBudget: z.coerce.number().int().min(0).optional(),
  moveInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sleepTime: z.string().trim().optional(),
  smokingHabit: z.string().trim().optional(),
  drinkingHabit: z.string().trim().optional(),
  workMode: z.string().trim().optional(),
  petPreference: z.string().trim().optional(),
});

exports.userIdParams = z.object({
  userId: z.string().uuid("Invalid userId"),
});

exports.feedbackBody = z.object({
  targetUserId: z.string().uuid("Invalid targetUserId"),
  feedback: z.enum(RECOMMENDATION_FEEDBACK_VALUES),
  reason: z.string().trim().max(100).optional().nullable(),
});
