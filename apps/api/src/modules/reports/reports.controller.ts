import type { RequestHandler } from "express";

import { sendSuccess } from "../../utils/api-response.js";
import * as service from "./reports.service.js";
import type { ReportUserInput } from "./reports.validator.js";

export const reportUser: RequestHandler = async (req, res) => {
  const { userId } = req.params as { userId: string };
  const data = await service.reportUser(req.auth!.userId, userId, req.body as ReportUserInput);
  sendSuccess(res, { status: 201, message: "Report submitted successfully", data });
};
