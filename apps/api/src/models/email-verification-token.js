"use strict";
const { DataTypes, Model } = require("sequelize");

/** Hashed single-use email verification token. Raw token is never persisted. */
class EmailVerificationToken extends Model {
  static initModel(sequelize) {
    EmailVerificationToken.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        tokenHash: { type: DataTypes.CHAR(64), allowNull: false, unique: true },
        expiresAt: { type: DataTypes.DATE, allowNull: false },
        usedAt: { type: DataTypes.DATE, allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "email_verification_tokens", modelName: "EmailVerificationToken" },
    );
  }
}

exports.EmailVerificationToken = EmailVerificationToken;
