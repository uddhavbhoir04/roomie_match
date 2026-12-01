import type { ZodError } from "zod";

import type { FieldError } from "./app-error.js";

export function zodToFieldErrors(error: ZodError, prefix?: string): FieldError[] {
  return error.issues.map((issue) => {
    const path = [prefix, ...issue.path.map(String)].filter(Boolean).join(".");
    return { field: path || null, message: issue.message };
  });
}
