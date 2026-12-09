"use strict";
const { DataTypes, Model } = require("sequelize");

exports.RECOMMENDATION_FEEDBACK_VALUES = ["RELEVANT", "NOT_RELEVANT", "INTERESTED", "NOT_INTERESTED"];

class RecommendationFeedback extends Model {
  static initModel(sequelize) {
    RecommendationFeedback.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        targetUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        feedback: { type: DataTypes.ENUM(...exports.RECOMMENDATION_FEEDBACK_VALUES), allowNull: false },
        reason: { type: DataTypes.STRING(100), allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "recommendation_feedback", modelName: "RecommendationFeedback" },
    );
  }
}

exports.RecommendationFeedback = RecommendationFeedback;
