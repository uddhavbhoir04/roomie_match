"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LifestyleProfile = void 0;
const sequelize_1 = require("sequelize");
const lifestyle_js_1 = require("../constants/lifestyle.js");
class LifestyleProfile extends sequelize_1.Model {
    static initModel(sequelize) {
        LifestyleProfile.init({
            id: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
            userId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false, unique: true },
            sleepTime: { type: sequelize_1.DataTypes.TIME, allowNull: true },
            wakeupTime: { type: sequelize_1.DataTypes.TIME, allowNull: true },
            cleaningFrequency: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.CLEANING_FREQUENCIES), allowNull: true },
            smokingHabit: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.SMOKING_HABITS), allowNull: true },
            drinkingHabit: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.DRINKING_HABITS), allowNull: true },
            workMode: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.WORK_MODES), allowNull: true },
            guestFrequency: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.GUEST_FREQUENCIES), allowNull: true },
            partyFrequency: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.PARTY_FREQUENCIES), allowNull: true },
            noisePreference: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.NOISE_PREFERENCES), allowNull: true },
            petPreference: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.PET_PREFERENCES), allowNull: true },
            privacyPreference: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.PRIVACY_PREFERENCES), allowNull: true },
            temperaturePreference: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.TEMPERATURE_PREFERENCES), allowNull: true },
            hobbies: { type: sequelize_1.DataTypes.JSON, allowNull: true },
            createdAt: sequelize_1.DataTypes.DATE,
            updatedAt: sequelize_1.DataTypes.DATE,
        }, { sequelize, tableName: "lifestyle_profiles", modelName: "LifestyleProfile" });
    }
}
exports.LifestyleProfile = LifestyleProfile;
