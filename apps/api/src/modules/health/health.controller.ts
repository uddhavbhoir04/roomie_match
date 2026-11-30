import type { RequestHandler } from "express";

import { checkDatabase } from "../../database/sequelize.js";
import { sendError, sendSuccess } from "../../utils/api-response.js";

export const getHealth: RequestHandler = (_req, res) => {
  sendSuccess(res, { message: "RoomieMatch API is running" });
};

export const getDatabaseHealth: RequestHandler = async (req, res) => {
  const db = await checkDatabase();
  if (!db.ok) {
    sendError(res, 503, {
      code: "SERVICE_UNAVAILABLE",
      message: "Database is unreachable",
      requestId: typeof req.id === "string" ? req.id : undefined,
    });
    return;
  }
  sendSuccess(res, { message: "Database is reachable", data: { database: "up", latencyMs: db.latencyMs } });
};
