"use strict";
const { DataTypes, Model } = require("sequelize");

exports.LISTING_REPORT_REASONS = [
  "FAKE_LISTING",
  "INCORRECT_PRICE",
  "SCAM",
  "INAPPROPRIATE_CONTENT",
  "DUPLICATE_LISTING",
  "OTHER",
];
exports.LISTING_REPORT_STATUSES = ["OPEN", "UNDER_REVIEW", "RESOLVED", "DISMISSED"];

class PropertyListingReport extends Model {
  static initModel(sequelize) {
    PropertyListingReport.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        publicId: { type: DataTypes.CHAR(36), allowNull: false, defaultValue: DataTypes.UUIDV4, unique: true },
        listingId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        reportedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        reason: { type: DataTypes.ENUM(...exports.LISTING_REPORT_REASONS), allowNull: false },
        description: { type: DataTypes.TEXT, allowNull: false },
        status: { type: DataTypes.ENUM(...exports.LISTING_REPORT_STATUSES), allowNull: false, defaultValue: "OPEN" },
        reviewedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
        reviewedAt: { type: DataTypes.DATE, allowNull: true },
        resolutionNotes: { type: DataTypes.TEXT, allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "property_listing_reports", modelName: "PropertyListingReport" },
    );
  }
}

exports.PropertyListingReport = PropertyListingReport;
