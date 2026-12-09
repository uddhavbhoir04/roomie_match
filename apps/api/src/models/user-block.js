"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserBlock = void 0;
const sequelize_1 = require("sequelize");
class UserBlock extends sequelize_1.Model {
    static initModel(sequelize) {
        UserBlock.init({
            id: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
            blockerUserId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            blockedUserId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            createdAt: sequelize_1.DataTypes.DATE,
            updatedAt: sequelize_1.DataTypes.DATE,
        }, { sequelize, tableName: "user_blocks", modelName: "UserBlock" });
    }
}
exports.UserBlock = UserBlock;
