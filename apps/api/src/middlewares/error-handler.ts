import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

import { isProduction } from "../config/env.js";
import { AppError } from "../utils/app-error.js";
import { sendError } from "../utils/api-response.js";

/** Centralised error handler — the only place that turns errors into HTTP responses. */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const requestId = typeof req.id === "string" ? req.id : undefined;

  if (err instanceof AppError) {
    if (err.statusCode >= 500) req.log?.error({ err }, err.message);
    return sendError(res, err.statusCode, {
      code: err.code,
      message: err.message,
      details: err.details,
      requestId,
    });
  }

  if (err instanceof ZodError) {
    return sendError(res, 422, {
      code: "VALIDATION_ERROR",
      message: "Request validation failed",
      details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      requestId,
    });
  }

  // Malformed JSON body from express.json()
  if (err && typeof err === "object" && "type" in err && err.type === "entity.parse.failed") {
    return sendError(res, 400, { code: "BAD_REQUEST", message: "Malformed JSON body", requestId });
  }
  if (err && typeof err === "object" && "type" in err && err.type === "entity.too.large") {
    return sendError(res, 413, { code: "BAD_REQUEST", message: "Request body too large", requestId });
  }

  req.log?.error({ err }, "Unhandled error");
  return sendError(res, 500, {
    code: "INTERNAL_ERROR",
    message: isProduction ? "Something went wrong" : err instanceof Error ? err.message : String(err),
    requestId,
  });
};
