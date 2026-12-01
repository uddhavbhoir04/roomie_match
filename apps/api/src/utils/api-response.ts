import type { Response } from "express";

import type { ErrorCode, FieldError } from "./app-error.js";

export interface SuccessBody<T> {
  success: true;
  message: string;
  data: T | null;
}

export interface ErrorBody {
  success: false;
  message: string;
  errors: FieldError[];
  code: ErrorCode;
  requestId?: string;
}

export function sendSuccess<T>(
  res: Response,
  { status = 200, message = "OK", data }: { status?: number; message?: string; data?: T } = {},
) {
  const body: SuccessBody<T> = { success: true, message, data: data ?? null };
  return res.status(status).json(body);
}

export function sendError(
  res: Response,
  status: number,
  { code, message, errors = [], requestId }: { code: ErrorCode; message: string; errors?: FieldError[]; requestId?: string },
) {
  const body: ErrorBody = { success: false, message, errors, code };
  if (requestId) body.requestId = requestId;
  return res.status(status).json(body);
}
