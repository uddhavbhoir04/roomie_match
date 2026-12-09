"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserLike = exports.LIKE_ACTIONS = void 0;
const sequelize_1 = require("sequelize");
exports.LIKE_ACTIONS = ["like", "pass"];
/** The latest LIKE/PASS decision of `fromUserId` about `toUserId` (one row per pair). */
class UserLike extends sequelize_1.Model {
    static initModel(sequelize) {
        UserLike.init({
            id: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
            fromUserId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            toUserId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            action: { type: sequelize_1.DataTypes.ENUM(...exports.LIKE_ACTIONS), allowNull: false },
            createdAt: sequelize_1.DataTypes.DATE,
            updatedAt: sequelize_1.DataTypes.DATE,
        }, { sequelize, tableName: "user_likes", modelName: "UserLike" });
    }
}
exports.UserLike = UserLike;
