"use strict";
const { DataTypes, Model } = require("sequelize");

/** Immutable audit log entry for administrative actions. */
class AdminAuditLog extends Model {
  static initModel(sequelize) {
    AdminAuditLog.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        publicId: { type: DataTypes.CHAR(36), allowNull: false, defaultValue: DataTypes.UUIDV4, unique: true },
        actorUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        action: { type: DataTypes.STRING(80), allowNull: false },
        targetType: { type: DataTypes.STRING(40), allowNull: false },
        targetPublicId: { type: DataTypes.CHAR(36), allowNull: false },
        details: { type: DataTypes.JSON, allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      },
      { sequelize, tableName: "admin_audit_logs", modelName: "AdminAuditLog", updatedAt: false },
    );
  }
}

exports.AdminAuditLog = AdminAuditLog;
