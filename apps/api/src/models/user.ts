import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize";

import { ACCOUNT_STATUSES, USER_ROLES, type AccountStatus, type UserRole } from "../constants/lifestyle.js";

export class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: CreationOptional<number>;
  declare publicId: CreationOptional<string>;
  declare fullName: string;
  declare email: string;
  declare phone: string | null;
  declare passwordHash: string;
  declare role: CreationOptional<UserRole>;
  declare accountStatus: CreationOptional<AccountStatus>;
  declare isEmailVerified: CreationOptional<boolean>;
  declare isPhoneVerified: CreationOptional<boolean>;
  declare lastLoginAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;

  static initModel(sequelize: Sequelize) {
    User.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        publicId: { type: DataTypes.CHAR(36), allowNull: false, defaultValue: DataTypes.UUIDV4, unique: true },
        fullName: { type: DataTypes.STRING(100), allowNull: false },
        email: { type: DataTypes.STRING(254), allowNull: false, unique: true },
        phone: { type: DataTypes.STRING(16), allowNull: true, unique: true },
        passwordHash: { type: DataTypes.STRING(255), allowNull: false },
        role: { type: DataTypes.ENUM(...USER_ROLES), allowNull: false, defaultValue: "user" },
        accountStatus: { type: DataTypes.ENUM(...ACCOUNT_STATUSES), allowNull: false, defaultValue: "active" },
        isEmailVerified: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        isPhoneVerified: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        lastLoginAt: { type: DataTypes.DATE, allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
        deletedAt: DataTypes.DATE,
      },
      {
        sequelize,
        tableName: "users",
        modelName: "User",
        paranoid: true,
        // Never load the password hash unless a caller explicitly opts in.
        defaultScope: { attributes: { exclude: ["passwordHash"] } },
        scopes: { withPassword: { attributes: { include: ["passwordHash"] } } },
      },
    );
  }
}
