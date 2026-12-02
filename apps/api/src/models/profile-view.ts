import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize";

/** One row per (viewer, viewed) pair; repeat views bump view_count and last_viewed_at. */
export class ProfileView extends Model<InferAttributes<ProfileView>, InferCreationAttributes<ProfileView>> {
  declare id: CreationOptional<number>;
  declare viewerUserId: number;
  declare viewedUserId: number;
  declare viewCount: CreationOptional<number>;
  declare firstViewedAt: CreationOptional<Date>;
  declare lastViewedAt: CreationOptional<Date>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize) {
    ProfileView.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        viewerUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        viewedUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        viewCount: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
        firstViewedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
        lastViewedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "user_profile_views", modelName: "ProfileView" },
    );
  }
}
