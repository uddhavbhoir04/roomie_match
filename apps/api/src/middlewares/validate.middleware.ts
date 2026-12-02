import type { RequestHandler } from "express";
import type { ZodType } from "zod";

import { AppError, type FieldError } from "../utils/app-error.js";
import { zodToFieldErrors } from "../utils/zod-errors.js";

interface Schemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

/**
 * Validates and normalises request input. Parsed values replace the raw ones,
 * so controllers only ever see data that passed the schema.
 * Body schemas are strict: unknown fields (e.g. an injected `userId`) are rejected.
 */
export function validate(schemas: Schemas): RequestHandler {
  return (req, _res, next) => {
    const errors: FieldError[] = [];

    if (schemas.params) {
      const r = schemas.params.safeParse(req.params);
      if (r.success) req.params = r.data as typeof req.params;
      else errors.push(...zodToFieldErrors(r.error, "params"));
    }
    if (schemas.query) {
      const r = schemas.query.safeParse(req.query ?? {});
      if (r.success) req.validatedQuery = r.data;
      else errors.push(...zodToFieldErrors(r.error, "query"));
    }
    if (schemas.body) {
      const r = schemas.body.safeParse(req.body ?? {});
      if (r.success) req.body = r.data;
      else errors.push(...zodToFieldErrors(r.error));
    }

    if (errors.length) return next(AppError.unprocessable("Validation failed", errors));
    next();
  };
}
