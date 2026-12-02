import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize";

export const LIKE_ACTIONS = ["like", "pass"] as const;
export type LikeAction = (typeof LIKE_ACTIONS)[number];

/** The latest LIKE/PASS decision of `fromUserId` about `toUserId` (one row per pair). */
export class UserLike extends Model<InferAttributes<UserLike>, InferCreationAttributes<UserLike>> {
  declare id: CreationOptional<number>;
  declare fromUserId: number;
  declare toUserId: number;
  declare action: LikeAction;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize) {
    UserLike.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        fromUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        toUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        action: { type: DataTypes.ENUM(...LIKE_ACTIONS), allowNull: false },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "user_likes", modelName: "UserLike" },
    );
  }
}
