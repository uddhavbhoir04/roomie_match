"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Message = exports.MESSAGE_TYPES = void 0;
const sequelize_1 = require("sequelize");
exports.MESSAGE_TYPES = ["TEXT", "SYSTEM"];
/** Chat message inside a conversation. Soft-deleted via `deletedAt`. */
class Message extends sequelize_1.Model {
    static initModel(sequelize) {
        Message.init({
            id: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
            publicId: { type: sequelize_1.DataTypes.CHAR(36), allowNull: false, defaultValue: sequelize_1.DataTypes.UUIDV4, unique: true },
            conversationId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            senderId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            messageType: { type: sequelize_1.DataTypes.ENUM(...exports.MESSAGE_TYPES), allowNull: false, defaultValue: "TEXT" },
            messageContent: { type: sequelize_1.DataTypes.TEXT, allowNull: false },
            clientMessageId: { type: sequelize_1.DataTypes.CHAR(36), allowNull: true },
            isRead: { type: sequelize_1.DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
            readAt: { type: sequelize_1.DataTypes.DATE, allowNull: true },
            createdAt: sequelize_1.DataTypes.DATE,
            updatedAt: sequelize_1.DataTypes.DATE,
            deletedAt: sequelize_1.DataTypes.DATE,
        }, { sequelize, tableName: "messages", modelName: "Message", paranoid: true });
    }
}
exports.Message = Message;
