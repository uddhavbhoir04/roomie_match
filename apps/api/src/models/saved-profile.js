"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SavedProfile = void 0;
const sequelize_1 = require("sequelize");
class SavedProfile extends sequelize_1.Model {
    static initModel(sequelize) {
        SavedProfile.init({
            id: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
            userId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            savedUserId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            createdAt: sequelize_1.DataTypes.DATE,
            updatedAt: sequelize_1.DataTypes.DATE,
        }, { sequelize, tableName: "user_saved_profiles", modelName: "SavedProfile" });
    }
}
exports.SavedProfile = SavedProfile;
