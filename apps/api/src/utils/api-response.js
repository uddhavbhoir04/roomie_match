"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendSuccess = sendSuccess;
exports.sendError = sendError;
function sendSuccess(res, { status = 200, message = "OK", data } = {}) {
    const body = { success: true, message, data: data ?? null };
    return res.status(status).json(body);
}
function sendError(res, status, { code, message, errors = [], requestId }) {
    const body = { success: false, message, errors, code };
    if (requestId)
        body.requestId = requestId;
    return res.status(status).json(body);
}
