"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RefreshToken = void 0;
const sequelize_1 = require("sequelize");
class RefreshToken extends sequelize_1.Model {
    static initModel(sequelize) {
        RefreshToken.init({
            id: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
            userId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            tokenHash: { type: sequelize_1.DataTypes.CHAR(64), allowNull: false, unique: true },
            familyId: { type: sequelize_1.DataTypes.CHAR(36), allowNull: false },
            expiresAt: { type: sequelize_1.DataTypes.DATE, allowNull: false },
            revokedAt: { type: sequelize_1.DataTypes.DATE, allowNull: true },
            replacedByTokenId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: true },
            createdByIp: { type: sequelize_1.DataTypes.STRING(45), allowNull: true },
            userAgent: { type: sequelize_1.DataTypes.STRING(255), allowNull: true },
            createdAt: sequelize_1.DataTypes.DATE,
            updatedAt: sequelize_1.DataTypes.DATE,
        }, { sequelize, tableName: "refresh_tokens", modelName: "RefreshToken" });
    }
}
exports.RefreshToken = RefreshToken;
