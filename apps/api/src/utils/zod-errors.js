"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.zodToFieldErrors = zodToFieldErrors;
function zodToFieldErrors(error, prefix) {
    return error.issues.map((issue) => {
        const path = [prefix, ...issue.path.map(String)].filter(Boolean).join(".");
        return { field: path || null, message: issue.message };
    });
}
