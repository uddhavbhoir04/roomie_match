import { createHash, randomBytes, randomUUID } from "node:crypto";

import { Op, type Transaction } from "sequelize";

import { env } from "../../config/env.js";
import { RefreshToken, sequelize, User } from "../../models/index.js";
import { AppError } from "../../utils/app-error.js";

export interface ClientMeta {
  ip?: string | undefined;
  userAgent?: string | undefined;
}

const hashToken = (raw: string) => createHash("sha256").update(raw).digest("hex");

/** Creates a new opaque refresh token. Only its SHA-256 hash is stored. */
export async function issueRefreshToken(
  userId: number,
  meta: ClientMeta,
  options: { familyId?: string; transaction?: Transaction } = {},
): Promise<{ raw: string; record: RefreshToken }> {
  const raw = randomBytes(32).toString("base64url");
  const record = await RefreshToken.create(
    {
      userId,
      tokenHash: hashToken(raw),
      familyId: options.familyId ?? randomUUID(),
      expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000),
      createdByIp: meta.ip?.slice(0, 45) ?? null,
      userAgent: meta.userAgent?.slice(0, 255) ?? null,
    },
    { transaction: options.transaction },
  );
  return { raw, record };
}

async function revokeFamily(familyId: string, transaction?: Transaction) {
  await RefreshToken.update(
    { revokedAt: new Date() },
    { where: { familyId, revokedAt: { [Op.is]: null } }, transaction },
  );
}

const invalid = () => AppError.unauthorized("Session has expired. Please log in again.", "REFRESH_TOKEN_INVALID");

/**
 * Rotation with reuse detection:
 * - a valid token is revoked and replaced by a new one in the same family;
 * - presenting an already-revoked token means it was stolen or replayed, so the whole family is revoked.
 */
export async function rotateRefreshToken(raw: string, meta: ClientMeta): Promise<{ user: User; raw: string }> {
  const outcome = await sequelize.transaction(async (transaction) => {
    const current = await RefreshToken.findOne({
      where: { tokenHash: hashToken(raw) },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!current) return { kind: "invalid" as const };

    if (current.revokedAt) {
      await revokeFamily(current.familyId, transaction);
      return { kind: "reused" as const };
    }
    if (current.expiresAt.getTime() <= Date.now()) return { kind: "invalid" as const };

    const user = await User.findByPk(current.userId, { transaction });
    if (!user || user.accountStatus !== "active") {
      await revokeFamily(current.familyId, transaction);
      return { kind: "invalid" as const };
    }

    const next = await issueRefreshToken(user.id, meta, { familyId: current.familyId, transaction });
    await current.update({ revokedAt: new Date(), replacedByTokenId: next.record.id }, { transaction });
    return { kind: "rotated" as const, user, raw: next.raw };
  });

  // Throw after commit so a detected reuse still revokes the family.
  if (outcome.kind !== "rotated") throw invalid();
  return { user: outcome.user, raw: outcome.raw };
}

/** Revokes every token in the session family of the given raw token. Unknown tokens are ignored. */
export async function revokeSessionByRawToken(raw: string): Promise<boolean> {
  const token = await RefreshToken.findOne({ where: { tokenHash: hashToken(raw) } });
  if (!token) return false;
  await revokeFamily(token.familyId);
  return true;
}
