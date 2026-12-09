"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Conversation = void 0;
const sequelize_1 = require("sequelize");
/** One-to-one conversation tied to a mutual match. Stored with userOneId < userTwoId. */
class Conversation extends sequelize_1.Model {
    static initModel(sequelize) {
        Conversation.init({
            id: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
            publicId: { type: sequelize_1.DataTypes.CHAR(36), allowNull: false, defaultValue: sequelize_1.DataTypes.UUIDV4, unique: true },
            matchId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false, unique: true },
            userOneId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            userTwoId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            lastMessageId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: true },
            lastMessageAt: { type: sequelize_1.DataTypes.DATE, allowNull: true },
            createdAt: sequelize_1.DataTypes.DATE,
            updatedAt: sequelize_1.DataTypes.DATE,
        }, { sequelize, tableName: "conversations", modelName: "Conversation" });
    }
}
exports.Conversation = Conversation;
