"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserReport = exports.REPORT_STATUSES = exports.REPORT_REASONS = void 0;
const sequelize_1 = require("sequelize");
exports.REPORT_REASONS = [
    "INAPPROPRIATE_BEHAVIOUR",
    "HARASSMENT",
    "SPAM",
    "FAKE_PROFILE",
    "SCAM",
    "OTHER",
];
exports.REPORT_STATUSES = ["open", "under_review", "resolved", "dismissed", "action_taken"];
/** Safety report submitted by one user against another. */
class UserReport extends sequelize_1.Model {
    static initModel(sequelize) {
        UserReport.init({
            id: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
            publicId: { type: sequelize_1.DataTypes.CHAR(36), allowNull: false, defaultValue: sequelize_1.DataTypes.UUIDV4, unique: true },
            reporterUserId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            reportedUserId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            reason: { type: sequelize_1.DataTypes.ENUM(...exports.REPORT_REASONS), allowNull: false },
            description: { type: sequelize_1.DataTypes.TEXT, allowNull: false },
            status: { type: sequelize_1.DataTypes.ENUM(...exports.REPORT_STATUSES), allowNull: false, defaultValue: "open" },
            reviewedByUserId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: true },
            moderationAction: { type: sequelize_1.DataTypes.STRING(100), allowNull: true },
            resolutionNotes: { type: sequelize_1.DataTypes.TEXT, allowNull: true },
            resolvedAt: { type: sequelize_1.DataTypes.DATE, allowNull: true },
            createdAt: sequelize_1.DataTypes.DATE,
            updatedAt: sequelize_1.DataTypes.DATE,
        }, { sequelize, tableName: "user_reports", modelName: "UserReport" });
    }
}
exports.UserReport = UserReport;
