"use strict";
const { DataTypes, Model } = require("sequelize");

class PropertyAmenity extends Model {
  static initModel(sequelize) {
    PropertyAmenity.init(
      {
        id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
        name: { type: DataTypes.STRING(60), allowNull: false, unique: true },
        icon: { type: DataTypes.STRING(60), allowNull: true },
        isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "property_amenities", modelName: "PropertyAmenity" },
    );
  }
}

exports.PropertyAmenity = PropertyAmenity;
