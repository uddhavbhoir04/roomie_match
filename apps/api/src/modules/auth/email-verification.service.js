"use strict";
const { createHash, randomBytes } = require("node:crypto");
const { Op } = require("sequelize");
const { env } = require("../../config/env.js");
const { EmailVerificationToken, User, sequelize } = require("../../models/index.js");
const { sendVerificationEmail: deliverVerificationEmail } = require("../../services/email.service.js");
const { AppError } = require("../../utils/app-error.js");

const hashToken = (raw) => createHash("sha256").update(raw).digest("hex");

async function sendVerificationEmail(userId) {
  const user = await User.findByPk(userId, {
    attributes: ["id", "email", "fullName", "isEmailVerified", "accountStatus"],
  });
  if (!user || user.accountStatus !== "active") {
    throw AppError.notFound("User not found");
  }
  if (user.isEmailVerified) {
    return { alreadyVerified: true, isEmailVerified: true };
  }

  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + env.EMAIL_VERIFICATION_TTL_HOURS * 60 * 60 * 1000);

  await sequelize.transaction(async (transaction) => {
    // Invalidate any previous unused tokens for this user.
    await EmailVerificationToken.update(
      { usedAt: new Date() },
      { where: { userId, usedAt: { [Op.is]: null } }, transaction },
    );
    await EmailVerificationToken.create(
      { userId, tokenHash, expiresAt },
      { transaction },
    );
  });

  const verifyUrl = `${env.APP_URL.replace(/\/$/, "")}/verify-email?token=${encodeURIComponent(rawToken)}`;
  await deliverVerificationEmail({ to: user.email, fullName: user.fullName, verifyUrl });

  return {
    alreadyVerified: false,
    isEmailVerified: false,
    expiresInHours: env.EMAIL_VERIFICATION_TTL_HOURS,
  };
}

async function verifyEmail(rawToken) {
  const tokenHash = hashToken(rawToken);

  return sequelize.transaction(async (transaction) => {
    const record = await EmailVerificationToken.findOne({
      where: { tokenHash },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!record || record.usedAt) {
      throw AppError.badRequest("Verification token is invalid or has already been used");
    }
    if (record.expiresAt.getTime() <= Date.now()) {
      throw AppError.badRequest("Verification token has expired");
    }

    const user = await User.findByPk(record.userId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!user || user.accountStatus !== "active") {
      throw AppError.badRequest("Verification token is invalid");
    }

    const now = new Date();
    await record.update({ usedAt: now }, { transaction });
    await EmailVerificationToken.update(
      { usedAt: now },
      { where: { userId: user.id, usedAt: { [Op.is]: null } }, transaction },
    );
    if (!user.isEmailVerified) {
      await user.update({ isEmailVerified: true }, { transaction });
    }

    return { isEmailVerified: true };
  });
}

async function getEmailVerificationStatus(userId) {
  const user = await User.findByPk(userId, { attributes: ["id", "email", "isEmailVerified"] });
  if (!user) {
    throw AppError.notFound("User not found");
  }
  return {
    isEmailVerified: Boolean(user.isEmailVerified),
    email: user.email,
  };
}

exports.sendVerificationEmail = sendVerificationEmail;
exports.verifyEmail = verifyEmail;
exports.getEmailVerificationStatus = getEmailVerificationStatus;
