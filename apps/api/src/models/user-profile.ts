import {
  DataTypes,
  Model,
  type CreationOptional,
  type ForeignKey,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize";

import {
  FOOD_PREFERENCES,
  GENDERS,
  ROOM_REQUIREMENTS,
  type FoodPreference,
  type Gender,
  type RoomRequirement,
} from "../constants/lifestyle.js";

export class UserProfile extends Model<InferAttributes<UserProfile>, InferCreationAttributes<UserProfile>> {
  declare id: CreationOptional<number>;
  declare userId: ForeignKey<number>;
  declare profileImage: CreationOptional<string | null>;
  declare age: CreationOptional<number | null>;
  declare gender: CreationOptional<Gender | null>;
  declare occupation: CreationOptional<string | null>;
  declare companyName: CreationOptional<string | null>;
  declare bio: CreationOptional<string | null>;
  declare foodPreference: CreationOptional<FoodPreference | null>;
  /** YYYY-MM-DD */
  declare moveInDate: CreationOptional<string | null>;
  declare roomRequirement: CreationOptional<RoomRequirement | null>;
  /** Whole rupees per month. */
  declare budgetMin: CreationOptional<number | null>;
  declare budgetMax: CreationOptional<number | null>;
  /** Server-computed; never accepted from clients. */
  declare profileCompletionPercentage: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize) {
    UserProfile.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, unique: true },
        profileImage: { type: DataTypes.STRING(500), allowNull: true },
        age: { type: DataTypes.TINYINT.UNSIGNED, allowNull: true },
        gender: { type: DataTypes.ENUM(...GENDERS), allowNull: true },
        occupation: { type: DataTypes.STRING(100), allowNull: true },
        companyName: { type: DataTypes.STRING(120), allowNull: true },
        bio: { type: DataTypes.STRING(500), allowNull: true },
        foodPreference: { type: DataTypes.ENUM(...FOOD_PREFERENCES), allowNull: true },
        moveInDate: { type: DataTypes.DATEONLY, allowNull: true },
        roomRequirement: { type: DataTypes.ENUM(...ROOM_REQUIREMENTS), allowNull: true },
        budgetMin: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
        budgetMax: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
        profileCompletionPercentage: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "user_profiles", modelName: "UserProfile" },
    );
  }
}
