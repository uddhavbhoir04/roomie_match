import { z } from "zod";
import { paginationSchema } from "./matching";

export const emailVerificationStatusSchema = z.object({
  isEmailVerified: z.boolean(),
  email: z.string(),
});

export const sendVerificationEmailSchema = z.object({
  alreadyVerified: z.boolean(),
  isEmailVerified: z.boolean(),
  expiresInHours: z.number().optional(),
});

export const verifyEmailResponseSchema = z.object({
  isEmailVerified: z.boolean(),
});

export const VERIFICATION_STATUSES = [
  "NOT_SUBMITTED",
  "PENDING",
  "APPROVED",
  "REJECTED",
  "RESUBMISSION_REQUIRED",
];

export const DOCUMENT_TYPES = [
  "PASSPORT",
  "DRIVING_LICENCE",
  "VOTER_ID",
  "COLLEGE_OR_WORK_ID",
];

export const userVerificationRecordSchema = z.object({
  verificationId: z.string(),
  verificationType: z.string(),
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "RESUBMISSION_REQUIRED"]),
  documentType: z.enum(DOCUMENT_TYPES),
  submittedAt: z.string(),
  reviewedAt: z.string().nullable(),
  rejectionReason: z.string().nullable(),
});

export const myVerificationSchema = z.object({
  status: z.enum(VERIFICATION_STATUSES),
  verification: userVerificationRecordSchema.nullable(),
  disclaimer: z.string(),
});

export const safetyGuidelinesSchema = z.object({
  guidelines: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      description: z.string(),
    }),
  ),
});

export const adminVerificationItemSchema = z.object({
  verificationId: z.string(),
  verificationType: z.string(),
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "RESUBMISSION_REQUIRED"]),
  documentType: z.string(),
  documentMimeType: z.string(),
  documentSizeBytes: z.number(),
  submittedAt: z.string(),
  reviewedAt: z.string().nullable(),
  rejectionReason: z.string().nullable(),
  user: z
    .object({
      userId: z.string(),
      fullName: z.string(),
      email: z.string(),
    })
    .nullable(),
  reviewedBy: z
    .object({
      userId: z.string(),
      fullName: z.string(),
    })
    .nullable(),
});

export const adminVerificationsListSchema = z.object({
  verifications: z.array(adminVerificationItemSchema),
  pagination: paginationSchema,
});

export const adminVerificationDetailSchema = z.object({
  verification: adminVerificationItemSchema,
});

export const adminReportItemSchema = z.object({
  reportId: z.string(),
  reason: z.string(),
  description: z.string(),
  status: z.string(),
  moderationAction: z.string().nullable(),
  resolutionNotes: z.string().nullable(),
  resolvedAt: z.string().nullable(),
  createdAt: z.string(),
  reporter: z
    .object({
      userId: z.string(),
      fullName: z.string(),
    })
    .nullable(),
  reportedUser: z
    .object({
      userId: z.string(),
      fullName: z.string(),
      accountStatus: z.string(),
    })
    .nullable(),
  reviewedBy: z
    .object({
      userId: z.string(),
      fullName: z.string(),
    })
    .nullable(),
});

export const adminReportsListSchema = z.object({
  reports: z.array(adminReportItemSchema),
  pagination: paginationSchema,
});

export const adminReportDetailSchema = z.object({
  report: adminReportItemSchema,
});

export const adminUserItemSchema = z.object({
  userId: z.string(),
  fullName: z.string(),
  email: z.string(),
  role: z.string(),
  accountStatus: z.string(),
  statusReason: z.string().nullable(),
  statusUpdatedAt: z.string().nullable(),
  isEmailVerified: z.boolean(),
  createdAt: z.string(),
});

export const adminUsersListSchema = z.object({
  users: z.array(adminUserItemSchema),
  pagination: paginationSchema,
});

export const adminUserDetailSchema = z.object({
  user: adminUserItemSchema,
});
