"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.offsetOf = exports.buildPagination = exports.paginationQuery = exports.MAX_PAGE_LIMIT = void 0;
const zod_1 = require("zod");
exports.MAX_PAGE_LIMIT = 50;
/** Shared `page` / `limit` query fields (offset pagination). */
exports.paginationQuery = {
    page: zod_1.z.coerce.number().int().min(1, "page must be at least 1").max(10_000).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(exports.MAX_PAGE_LIMIT, `limit must be at most ${exports.MAX_PAGE_LIMIT}`).default(10),
};
const buildPagination = (page, limit, total) => ({
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
});
exports.buildPagination = buildPagination;
const offsetOf = (page, limit) => (page - 1) * limit;
exports.offsetOf = offsetOf;
