import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize";

/** One-to-one conversation tied to a mutual match. Stored with userOneId < userTwoId. */
export class Conversation extends Model<InferAttributes<Conversation>, InferCreationAttributes<Conversation>> {
  declare id: CreationOptional<number>;
  declare publicId: CreationOptional<string>;
  declare matchId: number;
  declare userOneId: number;
  declare userTwoId: number;
  declare lastMessageId: CreationOptional<number | null>;
  declare lastMessageAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize) {
    Conversation.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        publicId: { type: DataTypes.CHAR(36), allowNull: false, defaultValue: DataTypes.UUIDV4, unique: true },
        matchId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, unique: true },
        userOneId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        userTwoId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        lastMessageId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
        lastMessageAt: { type: DataTypes.DATE, allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "conversations", modelName: "Conversation" },
    );
  }
}
