"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LifestylePreference = void 0;
const sequelize_1 = require("sequelize");
const lifestyle_js_1 = require("../constants/lifestyle.js");
class LifestylePreference extends sequelize_1.Model {
    static initModel(sequelize) {
        LifestylePreference.init({
            id: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
            userId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            preferenceKey: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.PREFERENCE_KEYS), allowNull: false },
            preferenceValue: { type: sequelize_1.DataTypes.JSON, allowNull: false },
            importanceLevel: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.IMPORTANCE_LEVELS), allowNull: false, defaultValue: "important" },
            isNonNegotiable: { type: sequelize_1.DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
            createdAt: sequelize_1.DataTypes.DATE,
            updatedAt: sequelize_1.DataTypes.DATE,
        }, {
            sequelize,
            tableName: "lifestyle_preferences",
            modelName: "LifestylePreference",
            indexes: [{ unique: true, fields: ["user_id", "preference_key"] }],
        });
    }
}
exports.LifestylePreference = LifestylePreference;
