import {
  DataTypes,
  Model,
  type CreationOptional,
  type ForeignKey,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize";

import {
  CLEANING_FREQUENCIES,
  DRINKING_HABITS,
  GUEST_FREQUENCIES,
  NOISE_PREFERENCES,
  PARTY_FREQUENCIES,
  PET_PREFERENCES,
  PRIVACY_PREFERENCES,
  SMOKING_HABITS,
  TEMPERATURE_PREFERENCES,
  WORK_MODES,
  type CleaningFrequency,
  type DrinkingHabit,
  type GuestFrequency,
  type NoisePreference,
  type PartyFrequency,
  type PetPreference,
  type PrivacyPreference,
  type SmokingHabit,
  type TemperaturePreference,
  type WorkMode,
} from "../constants/lifestyle.js";

export class LifestyleProfile extends Model<
  InferAttributes<LifestyleProfile>,
  InferCreationAttributes<LifestyleProfile>
> {
  declare id: CreationOptional<number>;
  declare userId: ForeignKey<number>;
  /** "HH:mm:ss" from MySQL TIME */
  declare sleepTime: CreationOptional<string | null>;
  declare wakeupTime: CreationOptional<string | null>;
  declare cleaningFrequency: CreationOptional<CleaningFrequency | null>;
  declare smokingHabit: CreationOptional<SmokingHabit | null>;
  declare drinkingHabit: CreationOptional<DrinkingHabit | null>;
  declare workMode: CreationOptional<WorkMode | null>;
  declare guestFrequency: CreationOptional<GuestFrequency | null>;
  declare partyFrequency: CreationOptional<PartyFrequency | null>;
  declare noisePreference: CreationOptional<NoisePreference | null>;
  declare petPreference: CreationOptional<PetPreference | null>;
  declare privacyPreference: CreationOptional<PrivacyPreference | null>;
  declare temperaturePreference: CreationOptional<TemperaturePreference | null>;
  declare hobbies: CreationOptional<string[] | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize) {
    LifestyleProfile.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, unique: true },
        sleepTime: { type: DataTypes.TIME, allowNull: true },
        wakeupTime: { type: DataTypes.TIME, allowNull: true },
        cleaningFrequency: { type: DataTypes.ENUM(...CLEANING_FREQUENCIES), allowNull: true },
        smokingHabit: { type: DataTypes.ENUM(...SMOKING_HABITS), allowNull: true },
        drinkingHabit: { type: DataTypes.ENUM(...DRINKING_HABITS), allowNull: true },
        workMode: { type: DataTypes.ENUM(...WORK_MODES), allowNull: true },
        guestFrequency: { type: DataTypes.ENUM(...GUEST_FREQUENCIES), allowNull: true },
        partyFrequency: { type: DataTypes.ENUM(...PARTY_FREQUENCIES), allowNull: true },
        noisePreference: { type: DataTypes.ENUM(...NOISE_PREFERENCES), allowNull: true },
        petPreference: { type: DataTypes.ENUM(...PET_PREFERENCES), allowNull: true },
        privacyPreference: { type: DataTypes.ENUM(...PRIVACY_PREFERENCES), allowNull: true },
        temperaturePreference: { type: DataTypes.ENUM(...TEMPERATURE_PREFERENCES), allowNull: true },
        hobbies: { type: DataTypes.JSON, allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "lifestyle_profiles", modelName: "LifestyleProfile" },
    );
  }
}
