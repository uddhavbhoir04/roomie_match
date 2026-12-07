export type ErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "AUTH_TOKEN_MISSING"
  | "AUTH_TOKEN_INVALID"
  | "AUTH_TOKEN_EXPIRED"
  | "INVALID_CREDENTIALS"
  | "REFRESH_TOKEN_INVALID"
  | "FORBIDDEN"
  | "ACCOUNT_SUSPENDED"
  | "ORIGIN_NOT_ALLOWED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "EMAIL_TAKEN"
  | "PHONE_TAKEN"
  | "PROFILE_INCOMPLETE"
  | "ALREADY_MATCHED"
  | "CONVERSATION_READ_ONLY"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMITED"
  | "SERVICE_UNAVAILABLE"
  | "INTERNAL_ERROR";

export interface FieldError {
  /** Dot-path of the offending field (e.g. "preferences.0.preferenceValue"), or null for request-level errors. */
  field: string | null;
  message: string;
}

/**
 * Operational error with an HTTP status and a stable machine-readable code.
 * Throw these from services/middlewares; the error handler turns them into the API envelope.
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: ErrorCode,
    message: string,
    public readonly errors: FieldError[] = [],
  ) {
    super(message);
    this.name = "AppError";
  }

  static badRequest(message = "Bad request", errors: FieldError[] = []) {
    return new AppError(400, "BAD_REQUEST", message, errors);
  }
  static unauthorized(message = "Authentication required", code: ErrorCode = "UNAUTHORIZED") {
    return new AppError(401, code, message);
  }
  static forbidden(message = "You do not have permission to perform this action", code: ErrorCode = "FORBIDDEN") {
    return new AppError(403, code, message);
  }
  static notFound(message = "Resource not found") {
    return new AppError(404, "NOT_FOUND", message);
  }
  static conflict(message: string, code: ErrorCode = "CONFLICT", errors: FieldError[] = []) {
    return new AppError(409, code, message, errors);
  }
  static unprocessable(message = "Validation failed", errors: FieldError[] = []) {
    return new AppError(422, "VALIDATION_ERROR", message, errors);
  }
  static unavailable(message = "Service unavailable") {
    return new AppError(503, "SERVICE_UNAVAILABLE", message);
  }
}
