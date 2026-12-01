export interface FieldError {
  field: string | null;
  message: string;
}

/** Every failed API call surfaces as an ApiError with a stable `code` (see apps/api/README.md). */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly errors: FieldError[];
  readonly requestId?: string;

  constructor(status: number, code: string, message: string, errors: FieldError[] = [], requestId?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
    this.requestId = requestId;
  }

  /** Field errors keyed by their path (e.g. { email: "Email is already registered" }). */
  get fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const e of this.errors) if (e.field && !out[e.field]) out[e.field] = e.message;
    return out;
  }

  get isNetworkError() {
    return this.code === "NETWORK_ERROR";
  }
}

const FRIENDLY: Record<string, string> = {
  NETWORK_ERROR: "We couldn't reach RoomieMatch. Check your connection and try again.",
  RATE_LIMITED: "Too many attempts. Please wait a few minutes and try again.",
  INTERNAL_ERROR: "Something went wrong on our side. Please try again.",
  SERVICE_UNAVAILABLE: "RoomieMatch is temporarily unavailable. Please try again shortly.",
  CONTRACT_ERROR: "We received an unexpected response. Please refresh and try again.",
};

/** A message suitable for a toast or form-level alert. */
export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof ApiError) return FRIENDLY[error.code] ?? error.message ?? fallback;
  return fallback;
}
