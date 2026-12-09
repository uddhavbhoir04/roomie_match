"use strict";
const { DataTypes, Model } = require("sequelize");

exports.VERIFICATION_TYPES = ["IDENTITY"];
exports.VERIFICATION_STATUSES = ["PENDING", "APPROVED", "REJECTED", "RESUBMISSION_REQUIRED"];
exports.DOCUMENT_TYPES = ["PASSPORT", "DRIVING_LICENCE", "VOTER_ID", "COLLEGE_OR_WORK_ID"];

/** Optional identity verification submission. */
class UserVerification extends Model {
  static initModel(sequelize) {
    UserVerification.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        publicId: { type: DataTypes.CHAR(36), allowNull: false, defaultValue: DataTypes.UUIDV4, unique: true },
        userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        verificationType: { type: DataTypes.ENUM(...exports.VERIFICATION_TYPES), allowNull: false, defaultValue: "IDENTITY" },
        status: { type: DataTypes.ENUM(...exports.VERIFICATION_STATUSES), allowNull: false, defaultValue: "PENDING" },
        documentStorageKey: { type: DataTypes.STRING(255), allowNull: false },
        documentType: { type: DataTypes.ENUM(...exports.DOCUMENT_TYPES), allowNull: false },
        documentMimeType: { type: DataTypes.STRING(100), allowNull: false },
        documentSizeBytes: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
        submittedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
        reviewedAt: { type: DataTypes.DATE, allowNull: true },
        reviewedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
        rejectionReason: { type: DataTypes.STRING(500), allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "user_verifications", modelName: "UserVerification" },
    );
  }
}

exports.UserVerification = UserVerification;
