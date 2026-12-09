"use strict";
const { DataTypes, Model } = require("sequelize");

class PropertyListingImage extends Model {
  static initModel(sequelize) {
    PropertyListingImage.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        publicId: { type: DataTypes.CHAR(36), allowNull: false, defaultValue: DataTypes.UUIDV4, unique: true },
        listingId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        imageUrl: { type: DataTypes.STRING(500), allowNull: false },
        storageKey: { type: DataTypes.STRING(255), allowNull: false },
        displayOrder: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "property_listing_images", modelName: "PropertyListingImage" },
    );
  }
}

exports.PropertyListingImage = PropertyListingImage;
