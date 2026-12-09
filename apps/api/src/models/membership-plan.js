"use strict";
const { DataTypes, Model } = require("sequelize");
const { BILLING_INTERVALS } = require("../constants/membership.js");

const decimalToNumber = (value) => (value === null || value === undefined ? null : Number(value));

class MembershipPlan extends Model {
  static initModel(sequelize) {
    MembershipPlan.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        publicId: { type: DataTypes.CHAR(36), allowNull: false, defaultValue: DataTypes.UUIDV4, unique: true },
        planCode: { type: DataTypes.STRING(40), allowNull: false, unique: true },
        planName: { type: DataTypes.STRING(80), allowNull: false },
        description: { type: DataTypes.TEXT, allowNull: true },
        billingInterval: { type: DataTypes.ENUM(...BILLING_INTERVALS), allowNull: false, defaultValue: "MONTHLY" },
        priceAmount: {
          type: DataTypes.DECIMAL(10, 2),
          allowNull: false,
          defaultValue: 0,
          get() {
            return decimalToNumber(this.getDataValue("priceAmount"));
          },
        },
        currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: "INR" },
        durationDays: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
        isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        displayOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "membership_plans", modelName: "MembershipPlan" },
    );
  }
}

exports.MembershipPlan = MembershipPlan;
