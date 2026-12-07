import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize";

/** Per-participant conversation settings (last read pointer, mute, per-user inbox hide). */
export class ConversationUserSetting extends Model<
  InferAttributes<ConversationUserSetting>,
  InferCreationAttributes<ConversationUserSetting>
> {
  declare id: CreationOptional<number>;
  declare conversationId: number;
  declare userId: number;
  declare lastReadMessageId: CreationOptional<number | null>;
  declare muted: CreationOptional<boolean>;
  declare hiddenAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize) {
    ConversationUserSetting.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        conversationId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        lastReadMessageId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
        muted: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        hiddenAt: { type: DataTypes.DATE, allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "conversation_user_settings", modelName: "ConversationUserSetting" },
    );
  }
}
