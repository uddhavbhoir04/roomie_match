import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize";

export const NOTIFICATION_TYPES = ["NEW_MATCH", "NEW_MESSAGE", "CHAT_ACTIVITY"] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/** Private in-app notification for a single user. */
export class UserNotification extends Model<InferAttributes<UserNotification>, InferCreationAttributes<UserNotification>> {
  declare id: CreationOptional<number>;
  declare publicId: CreationOptional<string>;
  declare userId: number;
  declare type: NotificationType;
  declare title: string;
  declare body: string;
  declare referenceId: CreationOptional<string | null>;
  declare isRead: CreationOptional<boolean>;
  declare readAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize) {
    UserNotification.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        publicId: { type: DataTypes.CHAR(36), allowNull: false, defaultValue: DataTypes.UUIDV4, unique: true },
        userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        type: { type: DataTypes.ENUM(...NOTIFICATION_TYPES), allowNull: false },
        title: { type: DataTypes.STRING(150), allowNull: false },
        body: { type: DataTypes.STRING(500), allowNull: false },
        referenceId: { type: DataTypes.CHAR(36), allowNull: true },
        isRead: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        readAt: { type: DataTypes.DATE, allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "user_notifications", modelName: "UserNotification" },
    );
  }
}
