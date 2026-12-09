"use strict";
const { DataTypes, Model } = require("sequelize");
const { LIMIT_PERIODS } = require("../constants/membership.js");

class PlanEntitlement extends Model {
  static initModel(sequelize) {
    PlanEntitlement.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        planId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        featureCode: { type: DataTypes.STRING(64), allowNull: false },
        isEnabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        limitValue: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
        limitPeriod: { type: DataTypes.ENUM(...LIMIT_PERIODS), allowNull: false, defaultValue: "NONE" },
        configuration: { type: DataTypes.JSON, allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "plan_entitlements", modelName: "PlanEntitlement" },
    );
  }
}

exports.PlanEntitlement = PlanEntitlement;
