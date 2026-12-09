"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserProfile = void 0;
const sequelize_1 = require("sequelize");
const lifestyle_js_1 = require("../constants/lifestyle.js");
class UserProfile extends sequelize_1.Model {
    static initModel(sequelize) {
        UserProfile.init({
            id: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
            userId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false, unique: true },
            profileImage: { type: sequelize_1.DataTypes.STRING(500), allowNull: true },
            age: { type: sequelize_1.DataTypes.TINYINT.UNSIGNED, allowNull: true },
            gender: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.GENDERS), allowNull: true },
            occupation: { type: sequelize_1.DataTypes.STRING(100), allowNull: true },
            companyName: { type: sequelize_1.DataTypes.STRING(120), allowNull: true },
            bio: { type: sequelize_1.DataTypes.STRING(500), allowNull: true },
            foodPreference: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.FOOD_PREFERENCES), allowNull: true },
            moveInDate: { type: sequelize_1.DataTypes.DATEONLY, allowNull: true },
            roomRequirement: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.ROOM_REQUIREMENTS), allowNull: true },
            budgetMin: { type: sequelize_1.DataTypes.INTEGER.UNSIGNED, allowNull: true },
            budgetMax: { type: sequelize_1.DataTypes.INTEGER.UNSIGNED, allowNull: true },
            profileCompletionPercentage: { type: sequelize_1.DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },
            createdAt: sequelize_1.DataTypes.DATE,
            updatedAt: sequelize_1.DataTypes.DATE,
        }, { sequelize, tableName: "user_profiles", modelName: "UserProfile" });
    }
}
exports.UserProfile = UserProfile;
