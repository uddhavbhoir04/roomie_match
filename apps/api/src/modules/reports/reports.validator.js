"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reportUserBody = void 0;
const zod_1 = require("zod");
const user_report_js_1 = require("../../models/user-report.js");
exports.reportUserBody = zod_1.z
    .object({
    reason: zod_1.z.enum(user_report_js_1.REPORT_REASONS),
    description: zod_1.z
        .string()
        .trim()
        .min(10, "Please provide at least 10 characters describing the issue")
        .max(2000, "Description must be at most 2000 characters"),
})
    .strict();
