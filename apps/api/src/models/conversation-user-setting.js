"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConversationUserSetting = void 0;
const sequelize_1 = require("sequelize");
/** Per-participant conversation settings (last read pointer, mute, per-user inbox hide). */
class ConversationUserSetting extends sequelize_1.Model {
    static initModel(sequelize) {
        ConversationUserSetting.init({
            id: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
            conversationId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            userId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            lastReadMessageId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: true },
            muted: { type: sequelize_1.DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
            hiddenAt: { type: sequelize_1.DataTypes.DATE, allowNull: true },
            createdAt: sequelize_1.DataTypes.DATE,
            updatedAt: sequelize_1.DataTypes.DATE,
        }, { sequelize, tableName: "conversation_user_settings", modelName: "ConversationUserSetting" });
    }
}
exports.ConversationUserSetting = ConversationUserSetting;
