"use strict";
const { DataTypes, Model } = require("sequelize");

exports.ASSISTED_MATCHING_STATUSES = [
  "REQUESTED",
  "UNDER_REVIEW",
  "SUGGESTED",
  "ACCEPTED",
  "DECLINED",
  "CLOSED",
];
exports.ASSISTED_DECISIONS = ["PENDING", "ACCEPTED", "DECLINED"];

class AssistedMatchingRequest extends Model {
  static initModel(sequelize) {
    AssistedMatchingRequest.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        publicId: { type: DataTypes.CHAR(36), allowNull: false, defaultValue: DataTypes.UUIDV4, unique: true },
        requesterId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        suggestedUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
        assignedAdminId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
        preferredCity: { type: DataTypes.STRING(40), allowNull: true },
        preferredLocalities: { type: DataTypes.JSON, allowNull: true },
        budgetMin: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
        budgetMax: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
        moveInDate: { type: DataTypes.DATEONLY, allowNull: true },
        notes: { type: DataTypes.TEXT, allowNull: true },
        adminNotes: { type: DataTypes.TEXT, allowNull: true },
        status: { type: DataTypes.ENUM(...exports.ASSISTED_MATCHING_STATUSES), allowNull: false, defaultValue: "REQUESTED" },
        requesterDecision: { type: DataTypes.ENUM(...exports.ASSISTED_DECISIONS), allowNull: false, defaultValue: "PENDING" },
        suggestedUserDecision: { type: DataTypes.ENUM(...exports.ASSISTED_DECISIONS), allowNull: false, defaultValue: "PENDING" },
        reviewedAt: { type: DataTypes.DATE, allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "assisted_matching_requests", modelName: "AssistedMatchingRequest" },
    );
  }
}

exports.AssistedMatchingRequest = AssistedMatchingRequest;
