import { z } from "zod";

import { REPORT_REASONS } from "../../models/user-report.js";

export const reportUserBody = z
  .object({
    reason: z.enum(REPORT_REASONS),
    description: z
      .string()
      .trim()
      .min(10, "Please provide at least 10 characters describing the issue")
      .max(2000, "Description must be at most 2000 characters"),
  })
  .strict();

export type ReportUserInput = z.infer<typeof reportUserBody>;
