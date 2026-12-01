import type { ErrorRequestHandler } from "express";
import {
  ConnectionError,
  ForeignKeyConstraintError,
  UniqueConstraintError,
  ValidationError as SequelizeValidationError,
} from "sequelize";
import { ZodError } from "zod";

import { isProduction } from "../config/env.js";
import { AppError } from "../utils/app-error.js";
import { sendError } from "../utils/api-response.js";
import { zodToFieldErrors } from "../utils/zod-errors.js";

const toCamel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

/** Centralised error handler — the only place that turns errors into HTTP responses. */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const requestId = typeof req.id === "string" ? req.id : undefined;

  if (err instanceof AppError) {
    if (err.statusCode >= 500) req.log?.error({ err }, err.message);
    return sendError(res, err.statusCode, { code: err.code, message: err.message, errors: err.errors, requestId });
  }

  if (err instanceof ZodError) {
    return sendError(res, 422, {
      code: "VALIDATION_ERROR",
      message: "Validation failed",
      errors: zodToFieldErrors(err),
      requestId,
    });
  }

  // Unique-key races that slipped past service-level checks. Never echo the offending value.
  if (err instanceof UniqueConstraintError) {
    return sendError(res, 409, {
      code: "CONFLICT",
      message: "A record with these details already exists",
      errors: err.errors.map((e) => ({ field: e.path ? toCamel(e.path) : null, message: "Already in use" })),
      requestId,
    });
  }
  if (err instanceof ForeignKeyConstraintError) {
    req.log?.warn({ err }, "Foreign key violation");
    return sendError(res, 409, { code: "CONFLICT", message: "Related record not found or still in use", requestId });
  }
  if (err instanceof SequelizeValidationError) {
    return sendError(res, 422, {
      code: "VALIDATION_ERROR",
      message: "Validation failed",
      errors: err.errors.map((e) => ({ field: e.path ? toCamel(e.path) : null, message: e.message })),
      requestId,
    });
  }
  if (err instanceof ConnectionError) {
    req.log?.error({ err }, "Database connection error");
    return sendError(res, 503, { code: "SERVICE_UNAVAILABLE", message: "Service temporarily unavailable", requestId });
  }

  // Body parser errors from express.json()
  if (err && typeof err === "object" && "type" in err) {
    if (err.type === "entity.parse.failed") {
      return sendError(res, 400, { code: "BAD_REQUEST", message: "Malformed JSON body", requestId });
    }
    if (err.type === "entity.too.large") {
      return sendError(res, 413, { code: "PAYLOAD_TOO_LARGE", message: "Request body too large", requestId });
    }
  }

  req.log?.error({ err }, "Unhandled error");
  return sendError(res, 500, {
    code: "INTERNAL_ERROR",
    message: isProduction ? "Something went wrong" : err instanceof Error ? err.message : String(err),
    requestId,
  });
};
