"use strict";
const { DataTypes, Model } = require("sequelize");

class PropertyListingAmenity extends Model {
  static initModel(sequelize) {
    PropertyListingAmenity.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        listingId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        amenityId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      },
      { sequelize, tableName: "property_listing_amenities", modelName: "PropertyListingAmenity", timestamps: false },
    );
  }
}

exports.PropertyListingAmenity = PropertyListingAmenity;
