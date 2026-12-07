import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize";

export const MESSAGE_TYPES = ["TEXT", "SYSTEM"] as const;
export type MessageType = (typeof MESSAGE_TYPES)[number];

/** Chat message inside a conversation. Soft-deleted via `deletedAt`. */
export class Message extends Model<InferAttributes<Message>, InferCreationAttributes<Message>> {
  declare id: CreationOptional<number>;
  declare publicId: CreationOptional<string>;
  declare conversationId: number;
  declare senderId: number;
  declare messageType: CreationOptional<MessageType>;
  declare messageContent: string;
  declare clientMessageId: CreationOptional<string | null>;
  declare isRead: CreationOptional<boolean>;
  declare readAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;

  static initModel(sequelize: Sequelize) {
    Message.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        publicId: { type: DataTypes.CHAR(36), allowNull: false, defaultValue: DataTypes.UUIDV4, unique: true },
        conversationId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        senderId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        messageType: { type: DataTypes.ENUM(...MESSAGE_TYPES), allowNull: false, defaultValue: "TEXT" },
        messageContent: { type: DataTypes.TEXT, allowNull: false },
        clientMessageId: { type: DataTypes.CHAR(36), allowNull: true },
        isRead: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        readAt: { type: DataTypes.DATE, allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
        deletedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "messages", modelName: "Message", paranoid: true },
    );
  }
}
