"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserNotification = exports.NOTIFICATION_TYPES = void 0;
const sequelize_1 = require("sequelize");
exports.NOTIFICATION_TYPES = ["NEW_MATCH", "NEW_MESSAGE", "CHAT_ACTIVITY"];
/** Private in-app notification for a single user. */
class UserNotification extends sequelize_1.Model {
    static initModel(sequelize) {
        UserNotification.init({
            id: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
            publicId: { type: sequelize_1.DataTypes.CHAR(36), allowNull: false, defaultValue: sequelize_1.DataTypes.UUIDV4, unique: true },
            userId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            type: { type: sequelize_1.DataTypes.ENUM(...exports.NOTIFICATION_TYPES), allowNull: false },
            title: { type: sequelize_1.DataTypes.STRING(150), allowNull: false },
            body: { type: sequelize_1.DataTypes.STRING(500), allowNull: false },
            referenceId: { type: sequelize_1.DataTypes.CHAR(36), allowNull: true },
            isRead: { type: sequelize_1.DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
            readAt: { type: sequelize_1.DataTypes.DATE, allowNull: true },
            createdAt: sequelize_1.DataTypes.DATE,
            updatedAt: sequelize_1.DataTypes.DATE,
        }, { sequelize, tableName: "user_notifications", modelName: "UserNotification" });
    }
}
exports.UserNotification = UserNotification;
