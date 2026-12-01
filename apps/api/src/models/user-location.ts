import {
  DataTypes,
  Model,
  type CreationOptional,
  type ForeignKey,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize";

const decimalToNumber = (value: unknown): number | null =>
  value === null || value === undefined ? null : Number(value);

export class UserLocation extends Model<InferAttributes<UserLocation>, InferCreationAttributes<UserLocation>> {
  declare id: CreationOptional<number>;
  declare userId: ForeignKey<number>;
  declare city: string;
  declare preferredLocalities: string[];
  declare latitude: CreationOptional<number | null>;
  declare longitude: CreationOptional<number | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize) {
    UserLocation.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, unique: true },
        city: { type: DataTypes.STRING(40), allowNull: false },
        preferredLocalities: { type: DataTypes.JSON, allowNull: false },
        // mysql2 returns DECIMAL as strings; expose numbers.
        latitude: {
          type: DataTypes.DECIMAL(9, 6),
          allowNull: true,
          get() {
            return decimalToNumber(this.getDataValue("latitude"));
          },
        },
        longitude: {
          type: DataTypes.DECIMAL(9, 6),
          allowNull: true,
          get() {
            return decimalToNumber(this.getDataValue("longitude"));
          },
        },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "user_locations", modelName: "UserLocation" },
    );
  }
}
