"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.issueRefreshToken = issueRefreshToken;
exports.rotateRefreshToken = rotateRefreshToken;
exports.revokeSessionByRawToken = revokeSessionByRawToken;
const node_crypto_1 = require("node:crypto");
const sequelize_1 = require("sequelize");
const env_js_1 = require("../../config/env.js");
const index_js_1 = require("../../models/index.js");
const app_error_js_1 = require("../../utils/app-error.js");
const hashToken = (raw) => (0, node_crypto_1.createHash)("sha256").update(raw).digest("hex");
/** Creates a new opaque refresh token. Only its SHA-256 hash is stored. */
async function issueRefreshToken(userId, meta, options = {}) {
    const raw = (0, node_crypto_1.randomBytes)(32).toString("base64url");
    const record = await index_js_1.RefreshToken.create({
        userId,
        tokenHash: hashToken(raw),
        familyId: options.familyId ?? (0, node_crypto_1.randomUUID)(),
        expiresAt: new Date(Date.now() + env_js_1.env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000),
        createdByIp: meta.ip?.slice(0, 45) ?? null,
        userAgent: meta.userAgent?.slice(0, 255) ?? null,
    }, { transaction: options.transaction });
    return { raw, record };
}
async function revokeFamily(familyId, transaction) {
    await index_js_1.RefreshToken.update({ revokedAt: new Date() }, { where: { familyId, revokedAt: { [sequelize_1.Op.is]: null } }, transaction });
}
const invalid = () => app_error_js_1.AppError.unauthorized("Session has expired. Please log in again.", "REFRESH_TOKEN_INVALID");
/**
 * Rotation with reuse detection:
 * - a valid token is revoked and replaced by a new one in the same family;
 * - presenting an already-revoked token means it was stolen or replayed, so the whole family is revoked.
 */
async function rotateRefreshToken(raw, meta) {
    const outcome = await index_js_1.sequelize.transaction(async (transaction) => {
        const current = await index_js_1.RefreshToken.findOne({
            where: { tokenHash: hashToken(raw) },
            transaction,
            lock: transaction.LOCK.UPDATE,
        });
        if (!current)
            return { kind: "invalid" };
        if (current.revokedAt) {
            await revokeFamily(current.familyId, transaction);
            return { kind: "reused" };
        }
        if (current.expiresAt.getTime() <= Date.now())
            return { kind: "invalid" };
        const user = await index_js_1.User.findByPk(current.userId, { transaction });
        if (!user || user.accountStatus !== "active") {
            await revokeFamily(current.familyId, transaction);
            return { kind: "invalid" };
        }
        const next = await issueRefreshToken(user.id, meta, { familyId: current.familyId, transaction });
        await current.update({ revokedAt: new Date(), replacedByTokenId: next.record.id }, { transaction });
        return { kind: "rotated", user, raw: next.raw };
    });
    // Throw after commit so a detected reuse still revokes the family.
    if (outcome.kind !== "rotated")
        throw invalid();
    return { user: outcome.user, raw: outcome.raw };
}
/** Revokes every token in the session family of the given raw token. Unknown tokens are ignored. */
async function revokeSessionByRawToken(raw) {
    const token = await index_js_1.RefreshToken.findOne({ where: { tokenHash: hashToken(raw) } });
    if (!token)
        return false;
    await revokeFamily(token.familyId);
    return true;
}
