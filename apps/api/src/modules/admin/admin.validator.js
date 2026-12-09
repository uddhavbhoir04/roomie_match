"use strict";
const { z } = require("zod");
const { paginationQuery } = require("../../utils/pagination.js");
const { VERIFICATION_STATUSES } = require("../../models/user-verification.js");

exports.verificationIdParams = z.object({
  verificationId: z.string().uuid("verificationId must be a valid UUID"),
});

exports.reportIdParams = z.object({
  reportId: z.string().uuid("reportId must be a valid UUID"),
});

exports.userIdParams = z.object({
  userId: z.string().uuid("userId must be a valid UUID"),
});

exports.listVerificationsQuery = z.object({
  ...paginationQuery,
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(VERIFICATION_STATUSES).optional(),
});

exports.reviewVerificationBody = z
  .strictObject({
    status: z.enum(["APPROVED", "REJECTED", "RESUBMISSION_REQUIRED"]),
    reason: z.string().trim().max(500).nullish(),
  })
  .superRefine((val, ctx) => {
    if ((val.status === "REJECTED" || val.status === "RESUBMISSION_REQUIRED") && !val.reason) {
      ctx.addIssue({
        code: "custom",
        path: ["reason"],
        message: "A reason is required when rejecting or requesting resubmission",
      });
    }
  });

exports.listReportsQuery = z.object({
  ...paginationQuery,
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(["OPEN", "UNDER_REVIEW", "RESOLVED", "DISMISSED"]).optional(),
});

exports.updateReportStatusBody = z.strictObject({
  status: z.enum(["OPEN", "UNDER_REVIEW", "RESOLVED", "DISMISSED"]),
  moderationAction: z.string().trim().max(100).nullish(),
  resolutionNotes: z.string().trim().max(2000).nullish(),
});

exports.listUsersQuery = z.object({
  ...paginationQuery,
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(["ACTIVE", "SUSPENDED", "DEACTIVATED"]).optional(),
  role: z.enum(["user", "listing_manager", "admin", "super_admin"]).optional(),
  search: z.string().trim().max(100).optional(),
});

exports.updateUserStatusBody = z
  .strictObject({
    status: z.enum(["ACTIVE", "SUSPENDED", "DEACTIVATED"]),
    reason: z.string().trim().max(500).nullish(),
  })
  .superRefine((val, ctx) => {
    if ((val.status === "SUSPENDED" || val.status === "DEACTIVATED") && !val.reason) {
      ctx.addIssue({
        code: "custom",
        path: ["reason"],
        message: "A reason is required when suspending or deactivating an account",
      });
    }
  });

exports.listAuditLogsQuery = z.object({
  ...paginationQuery,
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

exports.listingIdParams = z.object({
  listingId: z.string().uuid("listingId must be a valid UUID"),
});

exports.amenityIdParams = z.object({
  amenityId: z.coerce.number().int().positive(),
});

exports.listAdminListingsQuery = z.object({
  ...paginationQuery,
  limit: z.coerce.number().int().min(1).max(50).default(20),
  moderationStatus: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
  status: z.enum(["AVAILABLE", "OCCUPIED", "INACTIVE"]).optional(),
});

exports.moderateListingBody = z
  .strictObject({
    action: z.enum(["APPROVE", "REJECT", "SUSPEND"]),
    reason: z.string().trim().max(500).nullish(),
  })
  .superRefine((val, ctx) => {
    if ((val.action === "REJECT" || val.action === "SUSPEND") && !val.reason) {
      ctx.addIssue({
        code: "custom",
        path: ["reason"],
        message: "A reason is required when rejecting or suspending a listing",
      });
    }
  });

exports.listAdminListingReportsQuery = z.object({
  ...paginationQuery,
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(["OPEN", "UNDER_REVIEW", "RESOLVED", "DISMISSED"]).optional(),
});

exports.updateListingReportStatusBody = z.strictObject({
  status: z.enum(["OPEN", "UNDER_REVIEW", "RESOLVED", "DISMISSED"]),
  resolutionNotes: z.string().trim().max(2000).nullish(),
});

exports.createAmenityBody = z.strictObject({
  name: z.string().trim().min(2).max(60).transform((s) => s.toUpperCase().replace(/\s+/g, "_")),
  icon: z.string().trim().max(60).nullish(),
});

exports.updateAmenityBody = z
  .strictObject({
    name: z.string().trim().min(2).max(60).transform((s) => s.toUpperCase().replace(/\s+/g, "_")).optional(),
    icon: z.string().trim().max(60).nullish(),
    isActive: z.boolean().optional(),
  })
  .strict();

exports.assistedRequestIdParams = z.object({
  requestId: z.string().uuid("Invalid requestId"),
});

exports.listAssistedMatchingRequestsQuery = z.object({
  ...paginationQuery,
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(["REQUESTED", "UNDER_REVIEW", "SUGGESTED", "ACCEPTED", "DECLINED", "CLOSED"]).optional(),
  city: z.string().trim().min(1).max(40).optional(),
  minBudget: z.coerce.number().int().min(0).optional(),
  maxBudget: z.coerce.number().int().min(0).optional(),
});

exports.updateAssistedMatchingRequestBody = z.strictObject({
  status: z.enum(["UNDER_REVIEW", "SUGGESTED", "CLOSED"]).optional(),
  suggestedUserId: z.string().uuid("Invalid suggestedUserId").nullish(),
  adminNotes: z.string().trim().max(2000).nullish(),
});
