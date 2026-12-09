"use strict";
const { DataTypes, Model } = require("sequelize");

exports.LISTING_TYPES = ["ROOM", "SHARED_ROOM", "PRIVATE_ROOM", "ENTIRE_FLAT", "FLAT_SHARE"];
exports.PROPERTY_TYPES = ["APARTMENT", "INDEPENDENT_HOUSE", "PG", "HOSTEL", "OTHER"];
exports.FURNISHING_STATUSES = ["FURNISHED", "SEMI_FURNISHED", "UNFURNISHED"];
exports.PREFERRED_TENANT_GENDERS = ["ANY", "FEMALE", "MALE"];
exports.OCCUPANCY_TYPES = ["SINGLE", "SHARED", "ANY"];
exports.LISTING_STATUSES = ["AVAILABLE", "OCCUPIED", "INACTIVE"];
exports.LISTING_MODERATION_STATUSES = ["PENDING", "APPROVED", "REJECTED"];

class PropertyListing extends Model {
  static initModel(sequelize) {
    PropertyListing.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        publicId: { type: DataTypes.CHAR(36), allowNull: false, defaultValue: DataTypes.UUIDV4, unique: true },
        ownerId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        title: { type: DataTypes.STRING(150), allowNull: false },
        description: { type: DataTypes.TEXT, allowNull: false },
        listingType: { type: DataTypes.ENUM(...exports.LISTING_TYPES), allowNull: false },
        propertyType: { type: DataTypes.ENUM(...exports.PROPERTY_TYPES), allowNull: false },
        city: { type: DataTypes.STRING(40), allowNull: false },
        locality: { type: DataTypes.STRING(60), allowNull: false },
        address: { type: DataTypes.STRING(255), allowNull: false },
        latitude: { type: DataTypes.DECIMAL(9, 6), allowNull: true },
        longitude: { type: DataTypes.DECIMAL(9, 6), allowNull: true },
        monthlyRent: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
        securityDeposit: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
        maintenanceCharges: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
        availableFrom: { type: DataTypes.DATEONLY, allowNull: false },
        totalBedrooms: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 1 },
        totalBathrooms: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 1 },
        furnishingStatus: { type: DataTypes.ENUM(...exports.FURNISHING_STATUSES), allowNull: false },
        preferredTenantGender: { type: DataTypes.ENUM(...exports.PREFERRED_TENANT_GENDERS), allowNull: false, defaultValue: "ANY" },
        occupancyType: { type: DataTypes.ENUM(...exports.OCCUPANCY_TYPES), allowNull: false, defaultValue: "SHARED" },
        status: { type: DataTypes.ENUM(...exports.LISTING_STATUSES), allowNull: false, defaultValue: "AVAILABLE" },
        moderationStatus: { type: DataTypes.ENUM(...exports.LISTING_MODERATION_STATUSES), allowNull: false, defaultValue: "PENDING" },
        moderationReason: { type: DataTypes.STRING(500), allowNull: true },
        moderatedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
        moderatedAt: { type: DataTypes.DATE, allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
        deletedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "property_listings", modelName: "PropertyListing", paranoid: true },
    );
  }
}

exports.PropertyListing = PropertyListing;
