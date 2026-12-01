import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

import { ApiError, errorMessage } from "@/lib/api/errors";

/**
 * Puts API field errors (errors[].field) onto matching form fields.
 * Returns a form-level message for anything that couldn't be attached to a field, or null.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  knownFields: readonly string[],
): string | null {
  if (!(error instanceof ApiError)) return errorMessage(error);
  let attached = 0;
  for (const e of error.errors) {
    if (e.field && knownFields.includes(e.field)) {
      setError(e.field as Path<T>, { type: "server", message: e.message }, { shouldFocus: attached === 0 });
      attached++;
    }
  }
  if (attached > 0 && attached === error.errors.length) return null;
  return error.code === "VALIDATION_ERROR" && attached > 0 ? null : errorMessage(error);
}
