import { UserReport } from "../../models/index.js";
import { AppError } from "../../utils/app-error.js";
import { findActiveUserId } from "../matching/subjects.repository.js";
import type { ReportUserInput } from "./reports.validator.js";

/**
 * Files a safety report against another active user.
 * Reporter identity is never exposed to the reported user.
 */
export async function reportUser(reporterId: number, targetPublicId: string, input: ReportUserInput) {
  const targetId = await findActiveUserId(targetPublicId);
  if (targetId === reporterId) {
    throw AppError.unprocessable("Validation failed", [{ field: "userId", message: "You can't report yourself" }]);
  }
  if (targetId === null) {
    throw AppError.notFound("User not found");
  }

  const report = await UserReport.create({
    reporterUserId: reporterId,
    reportedUserId: targetId,
    reason: input.reason,
    description: input.description,
  });
  await report.reload();

  return {
    report: {
      reportId: report.publicId,
      reason: report.reason,
      status: report.status,
      createdAt: report.createdAt.toISOString(),
    },
  };
}
