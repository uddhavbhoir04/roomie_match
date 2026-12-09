"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listMatchesQuery = exports.matchIdParams = void 0;
const zod_1 = require("zod");
const pagination_js_1 = require("../../utils/pagination.js");
/** Matches are addressed by their public UUID, never the internal numeric id. */
exports.matchIdParams = zod_1.z.object({ matchId: zod_1.z.uuid("Invalid match id") });
exports.listMatchesQuery = zod_1.z.object({
    ...pagination_js_1.paginationQuery,
    /** `active` (default) or `all` (active + unmatched). Blocked matches are never listed. */
    status: zod_1.z.enum(["active", "all"]).default("active"),
});
