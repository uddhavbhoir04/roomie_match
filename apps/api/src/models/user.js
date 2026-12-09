"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.User = void 0;
const sequelize_1 = require("sequelize");
const lifestyle_js_1 = require("../constants/lifestyle.js");
class User extends sequelize_1.Model {
    static initModel(sequelize) {
        User.init({
            id: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
            publicId: { type: sequelize_1.DataTypes.CHAR(36), allowNull: false, defaultValue: sequelize_1.DataTypes.UUIDV4, unique: true },
            fullName: { type: sequelize_1.DataTypes.STRING(100), allowNull: false },
            email: { type: sequelize_1.DataTypes.STRING(254), allowNull: false, unique: true },
            phone: { type: sequelize_1.DataTypes.STRING(16), allowNull: true, unique: true },
            passwordHash: { type: sequelize_1.DataTypes.STRING(255), allowNull: false },
            role: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.USER_ROLES), allowNull: false, defaultValue: "user" },
            accountStatus: { type: sequelize_1.DataTypes.ENUM(...lifestyle_js_1.ACCOUNT_STATUSES), allowNull: false, defaultValue: "active" },
            statusReason: { type: sequelize_1.DataTypes.STRING(500), allowNull: true },
            statusUpdatedAt: { type: sequelize_1.DataTypes.DATE, allowNull: true },
            statusUpdatedBy: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: true },
            isEmailVerified: { type: sequelize_1.DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
            isPhoneVerified: { type: sequelize_1.DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
            lastLoginAt: { type: sequelize_1.DataTypes.DATE, allowNull: true },
            createdAt: sequelize_1.DataTypes.DATE,
            updatedAt: sequelize_1.DataTypes.DATE,
            deletedAt: sequelize_1.DataTypes.DATE,
        }, {
            sequelize,
            tableName: "users",
            modelName: "User",
            paranoid: true,
            // Never load the password hash unless a caller explicitly opts in.
            defaultScope: { attributes: { exclude: ["passwordHash"] } },
            scopes: { withPassword: { attributes: { include: ["passwordHash"] } } },
        });
    }
}
exports.User = User;
