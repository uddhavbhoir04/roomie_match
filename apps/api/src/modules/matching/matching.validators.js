"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userIdParams = exports.publicUserId = void 0;
const zod_1 = require("zod");
/** A user's public id (UUID). Internal numeric ids are never accepted from clients. */
exports.publicUserId = zod_1.z.uuid("Invalid user id");
exports.userIdParams = zod_1.z.object({ userId: exports.publicUserId });
