"use strict";
const { DataTypes, Model } = require("sequelize");

class MembershipUsage extends Model {
  static initModel(sequelize) {
    MembershipUsage.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        featureCode: { type: DataTypes.STRING(64), allowNull: false },
        usageCount: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
        periodStart: { type: DataTypes.DATE, allowNull: false },
        periodEnd: { type: DataTypes.DATE, allowNull: false },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "membership_usage", modelName: "MembershipUsage" },
    );
  }
}

exports.MembershipUsage = MembershipUsage;
