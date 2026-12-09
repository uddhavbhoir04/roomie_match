import { ApiError, errorMessage } from "@/lib/api/errors";
/**
 * Puts API field errors (errors[].field) onto matching form fields.
 * Returns a form-level message for anything that couldn't be attached to a field, or null.
 */
export function applyServerErrors(error, setError, knownFields) {
    if (!(error instanceof ApiError))
        return errorMessage(error);
    let attached = 0;
    for (const e of error.errors) {
        if (e.field && knownFields.includes(e.field)) {
            setError(e.field, { type: "server", message: e.message }, { shouldFocus: attached === 0 });
            attached++;
        }
    }
    if (attached > 0 && attached === error.errors.length)
        return null;
    return error.code === "VALIDATION_ERROR" && attached > 0 ? null : errorMessage(error);
}
