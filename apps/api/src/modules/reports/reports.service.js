"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reportUser = reportUser;
const index_js_1 = require("../../models/index.js");
const app_error_js_1 = require("../../utils/app-error.js");
const subjects_repository_js_1 = require("../matching/subjects.repository.js");
/**
 * Files a safety report against another active user.
 * Reporter identity is never exposed to the reported user.
 */
async function reportUser(reporterId, targetPublicId, input) {
    const targetId = await (0, subjects_repository_js_1.findActiveUserId)(targetPublicId);
    if (targetId === reporterId) {
        throw app_error_js_1.AppError.unprocessable("Validation failed", [{ field: "userId", message: "You can't report yourself" }]);
    }
    if (targetId === null) {
        throw app_error_js_1.AppError.notFound("User not found");
    }
    const report = await index_js_1.UserReport.create({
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
