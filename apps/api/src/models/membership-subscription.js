"use strict";
const { DataTypes, Model } = require("sequelize");
const { SUBSCRIPTION_SOURCES, SUBSCRIPTION_STATUSES } = require("../constants/membership.js");

class MembershipSubscription extends Model {
  static initModel(sequelize) {
    MembershipSubscription.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        publicId: { type: DataTypes.CHAR(36), allowNull: false, defaultValue: DataTypes.UUIDV4, unique: true },
        userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        planId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        status: { type: DataTypes.ENUM(...SUBSCRIPTION_STATUSES), allowNull: false, defaultValue: "ACTIVE" },
        startedAt: { type: DataTypes.DATE, allowNull: false },
        expiresAt: { type: DataTypes.DATE, allowNull: true },
        cancelledAt: { type: DataTypes.DATE, allowNull: true },
        source: { type: DataTypes.ENUM(...SUBSCRIPTION_SOURCES), allowNull: false, defaultValue: "SYSTEM" },
        externalReference: { type: DataTypes.STRING(120), allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "membership_subscriptions", modelName: "MembershipSubscription" },
    );
  }
}

exports.MembershipSubscription = MembershipSubscription;
