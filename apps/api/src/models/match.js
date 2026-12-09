"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.canonicalPair = exports.Match = exports.MATCH_STATUSES = void 0;
const sequelize_1 = require("sequelize");
exports.MATCH_STATUSES = ["active", "unmatched", "blocked"];
/** Mutual match. Always stored with userOneId < userTwoId. */
class Match extends sequelize_1.Model {
    static initModel(sequelize) {
        Match.init({
            id: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
            publicId: { type: sequelize_1.DataTypes.CHAR(36), allowNull: false, defaultValue: sequelize_1.DataTypes.UUIDV4, unique: true },
            userOneId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            userTwoId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            compatibilityScoreAtMatch: { type: sequelize_1.DataTypes.TINYINT.UNSIGNED, allowNull: false },
            status: { type: sequelize_1.DataTypes.ENUM(...exports.MATCH_STATUSES), allowNull: false, defaultValue: "active" },
            matchedAt: { type: sequelize_1.DataTypes.DATE, allowNull: false, defaultValue: sequelize_1.DataTypes.NOW },
            endedAt: { type: sequelize_1.DataTypes.DATE, allowNull: true },
            endedByUserId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: true },
            createdAt: sequelize_1.DataTypes.DATE,
            updatedAt: sequelize_1.DataTypes.DATE,
        }, { sequelize, tableName: "matches", modelName: "Match" });
    }
}
exports.Match = Match;
/** Canonical (smaller, larger) ordering of a user pair. */
const canonicalPair = (a, b) => (a < b ? [a, b] : [b, a]);
exports.canonicalPair = canonicalPair;
