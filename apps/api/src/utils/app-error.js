"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppError = void 0;
/**
 * Operational error with an HTTP status and a stable machine-readable code.
 * Throw these from services/middlewares; the error handler turns them into the API envelope.
 */
class AppError extends Error {
    statusCode;
    code;
    errors;
    constructor(statusCode, code, message, errors = []) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.errors = errors;
        this.name = "AppError";
    }
    static badRequest(message = "Bad request", errors = []) {
        return new AppError(400, "BAD_REQUEST", message, errors);
    }
    static unauthorized(message = "Authentication required", code = "UNAUTHORIZED") {
        return new AppError(401, code, message);
    }
    static forbidden(message = "You do not have permission to perform this action", code = "FORBIDDEN") {
        return new AppError(403, code, message);
    }
    static notFound(message = "Resource not found") {
        return new AppError(404, "NOT_FOUND", message);
    }
    static conflict(message, code = "CONFLICT", errors = []) {
        return new AppError(409, code, message, errors);
    }
    static unprocessable(message = "Validation failed", errors = []) {
        return new AppError(422, "VALIDATION_ERROR", message, errors);
    }
    static unavailable(message = "Service unavailable") {
        return new AppError(503, "SERVICE_UNAVAILABLE", message);
    }
}
exports.AppError = AppError;
