import type { Response } from "express";

import type { ErrorCode } from "./app-error.js";

export interface SuccessBody<T> {
  success: true;
  message?: string;
  data?: T;
  meta?: Record<string, unknown>;
}

export interface ErrorBody {
  success: false;
  error: { code: ErrorCode; message: string; details?: unknown; requestId?: string };
}

export function sendSuccess<T>(
  res: Response,
  { status = 200, message, data, meta }: { status?: number; message?: string; data?: T; meta?: Record<string, unknown> } = {},
) {
  const body: SuccessBody<T> = { success: true };
  if (message !== undefined) body.message = message;
  if (data !== undefined) body.data = data;
  if (meta !== undefined) body.meta = meta;
  return res.status(status).json(body);
}

export function sendError(res: Response, status: number, error: ErrorBody["error"]) {
  const body: ErrorBody = { success: false, error };
  return res.status(status).json(body);
}
