import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize";

export const MATCH_STATUSES = ["active", "unmatched", "blocked"] as const;
export type MatchStatus = (typeof MATCH_STATUSES)[number];

/** Mutual match. Always stored with userOneId < userTwoId. */
export class Match extends Model<InferAttributes<Match>, InferCreationAttributes<Match>> {
  declare id: CreationOptional<number>;
  /** UUID exposed as `matchId`; the numeric id never leaves the API. */
  declare publicId: CreationOptional<string>;
  declare userOneId: number;
  declare userTwoId: number;
  declare compatibilityScoreAtMatch: number;
  declare status: CreationOptional<MatchStatus>;
  declare matchedAt: CreationOptional<Date>;
  declare endedAt: CreationOptional<Date | null>;
  declare endedByUserId: CreationOptional<number | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize) {
    Match.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        publicId: { type: DataTypes.CHAR(36), allowNull: false, defaultValue: DataTypes.UUIDV4, unique: true },
        userOneId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        userTwoId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        compatibilityScoreAtMatch: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false },
        status: { type: DataTypes.ENUM(...MATCH_STATUSES), allowNull: false, defaultValue: "active" },
        matchedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
        endedAt: { type: DataTypes.DATE, allowNull: true },
        endedByUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "matches", modelName: "Match" },
    );
  }
}

/** Canonical (smaller, larger) ordering of a user pair. */
export const canonicalPair = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);
