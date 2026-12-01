import {
  DataTypes,
  Model,
  type CreationOptional,
  type ForeignKey,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize";

import { IMPORTANCE_LEVELS, PREFERENCE_KEYS, type ImportanceLevel, type PreferenceKey } from "../constants/lifestyle.js";

export type PreferenceValue = string | string[] | { min: number; max: number };

export class LifestylePreference extends Model<
  InferAttributes<LifestylePreference>,
  InferCreationAttributes<LifestylePreference>
> {
  declare id: CreationOptional<number>;
  declare userId: ForeignKey<number>;
  declare preferenceKey: PreferenceKey;
  declare preferenceValue: PreferenceValue;
  declare importanceLevel: CreationOptional<ImportanceLevel>;
  declare isNonNegotiable: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize) {
    LifestylePreference.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        preferenceKey: { type: DataTypes.ENUM(...PREFERENCE_KEYS), allowNull: false },
        preferenceValue: { type: DataTypes.JSON, allowNull: false },
        importanceLevel: { type: DataTypes.ENUM(...IMPORTANCE_LEVELS), allowNull: false, defaultValue: "important" },
        isNonNegotiable: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      {
        sequelize,
        tableName: "lifestyle_preferences",
        modelName: "LifestylePreference",
        indexes: [{ unique: true, fields: ["user_id", "preference_key"] }],
      },
    );
  }
}
