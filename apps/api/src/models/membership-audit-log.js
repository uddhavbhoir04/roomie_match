"use strict";
const { DataTypes, Model } = require("sequelize");

class MembershipAuditLog extends Model {
  static initModel(sequelize) {
    MembershipAuditLog.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        adminUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
        action: { type: DataTypes.STRING(64), allowNull: false },
        oldValue: { type: DataTypes.JSON, allowNull: true },
        newValue: { type: DataTypes.JSON, allowNull: true },
        reason: { type: DataTypes.STRING(500), allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      },
      { sequelize, tableName: "membership_audit_logs", modelName: "MembershipAuditLog", updatedAt: false },
    );
  }
}

exports.MembershipAuditLog = MembershipAuditLog;
