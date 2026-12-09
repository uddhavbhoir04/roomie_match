"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProfileView = void 0;
const sequelize_1 = require("sequelize");
/** One row per (viewer, viewed) pair; repeat views bump view_count and last_viewed_at. */
class ProfileView extends sequelize_1.Model {
    static initModel(sequelize) {
        ProfileView.init({
            id: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
            viewerUserId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            viewedUserId: { type: sequelize_1.DataTypes.BIGINT.UNSIGNED, allowNull: false },
            viewCount: { type: sequelize_1.DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
            firstViewedAt: { type: sequelize_1.DataTypes.DATE, allowNull: false, defaultValue: sequelize_1.DataTypes.NOW },
            lastViewedAt: { type: sequelize_1.DataTypes.DATE, allowNull: false, defaultValue: sequelize_1.DataTypes.NOW },
            createdAt: sequelize_1.DataTypes.DATE,
            updatedAt: sequelize_1.DataTypes.DATE,
        }, { sequelize, tableName: "user_profile_views", modelName: "ProfileView" });
    }
}
exports.ProfileView = ProfileView;
