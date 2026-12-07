import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize";

export const REPORT_REASONS = [
  "INAPPROPRIATE_BEHAVIOUR",
  "HARASSMENT",
  "SPAM",
  "FAKE_PROFILE",
  "SCAM",
  "OTHER",
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_STATUSES = ["open", "under_review", "action_taken", "dismissed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** Safety report submitted by one user against another. */
export class UserReport extends Model<InferAttributes<UserReport>, InferCreationAttributes<UserReport>> {
  declare id: CreationOptional<number>;
  declare publicId: CreationOptional<string>;
  declare reporterUserId: number;
  declare reportedUserId: number;
  declare reason: ReportReason;
  declare description: string;
  declare status: CreationOptional<ReportStatus>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize) {
    UserReport.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        publicId: { type: DataTypes.CHAR(36), allowNull: false, defaultValue: DataTypes.UUIDV4, unique: true },
        reporterUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        reportedUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        reason: { type: DataTypes.ENUM(...REPORT_REASONS), allowNull: false },
        description: { type: DataTypes.TEXT, allowNull: false },
        status: { type: DataTypes.ENUM(...REPORT_STATUSES), allowNull: false, defaultValue: "open" },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "user_reports", modelName: "UserReport" },
    );
  }
}
