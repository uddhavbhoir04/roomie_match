"use strict";
const { DataTypes, Model } = require("sequelize");

class SavedPropertyListing extends Model {
  static initModel(sequelize) {
    SavedPropertyListing.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        listingId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "saved_property_listings", modelName: "SavedPropertyListing" },
    );
  }
}

exports.SavedPropertyListing = SavedPropertyListing;
