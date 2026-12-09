"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.genRequestId = genRequestId;
const node_crypto_1 = require("node:crypto");
const HEADER = "x-request-id";
const SAFE_ID = /^[A-Za-z0-9._-]{8,64}$/;
/** Reuse a well-formed incoming X-Request-Id (e.g. from a proxy) or mint a new one. */
function genRequestId(req, res) {
    const incoming = req.headers[HEADER];
    const id = typeof incoming === "string" && SAFE_ID.test(incoming) ? incoming : (0, node_crypto_1.randomUUID)();
    res.setHeader(HEADER, id);
    return id;
}
