"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notFound = void 0;
const app_error_js_1 = require("../utils/app-error.js");
const notFound = (req, _res, next) => {
    next(app_error_js_1.AppError.notFound(`Route ${req.method} ${req.path} not found`));
};
exports.notFound = notFound;
