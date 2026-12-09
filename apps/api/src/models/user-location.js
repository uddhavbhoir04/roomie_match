"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserLocation = void 0;
const sequelize_1 = require("sequelize");
const decimalToNumber = (value) => value === null || value === undefined ? null : Number(value);
class UserLocation extends sequelize_1.Model {
    static initModel(sequelize) {
        UserLocation.init({
            id: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
            userId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false, unique: true },
            city: { type: sequelize_1.DataTypes.STRING(40), allowNull: false },
            preferredLocalities: { type: sequelize_1.DataTypes.JSON, allowNull: false },
            // mysql2 returns DECIMAL as strings; expose numbers.
            latitude: {
                type: sequelize_1.DataTypes.DECIMAL(9, 6),
                allowNull: true,
                get() {
                    return decimalToNumber(this.getDataValue("latitude"));
                },
            },
            longitude: {
                type: sequelize_1.DataTypes.DECIMAL(9, 6),
                allowNull: true,
                get() {
                    return decimalToNumber(this.getDataValue("longitude"));
                },
            },
            createdAt: sequelize_1.DataTypes.DATE,
            updatedAt: sequelize_1.DataTypes.DATE,
        }, { sequelize, tableName: "user_locations", modelName: "UserLocation" });
    }
}
exports.UserLocation = UserLocation;
