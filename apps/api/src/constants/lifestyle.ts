/**
 * Allowed values shared by models, validators and the completion service.
 * Migrations keep their own frozen copies — changing a list here requires a new migration.
 */

export const GENDERS = ["female", "male", "non_binary", "prefer_not_to_say"] as const;
export const FOOD_PREFERENCES = ["vegetarian", "eggetarian", "non_vegetarian", "vegan", "jain", "no_preference"] as const;
export const ROOM_REQUIREMENTS = ["looking_for_room", "have_room", "either"] as const;

export const CLEANING_FREQUENCIES = ["daily", "every_few_days", "weekly", "rarely"] as const;
export const SMOKING_HABITS = ["never", "outside_only", "occasionally", "regularly"] as const;
export const DRINKING_HABITS = ["never", "occasionally", "socially", "regularly"] as const;
export const WORK_MODES = ["office", "hybrid", "remote", "night_shift", "student", "irregular"] as const;
export const GUEST_FREQUENCIES = ["never", "rarely", "occasionally", "often"] as const;
export const PARTY_FREQUENCIES = ["never", "rarely", "occasionally", "often"] as const;
export const NOISE_PREFERENCES = ["quiet", "moderate", "lively"] as const;
export const PET_PREFERENCES = ["have_pets", "love_pets", "ok_with_pets", "no_pets", "allergic"] as const;
export const PRIVACY_PREFERENCES = ["very_private", "balanced", "social"] as const;
export const TEMPERATURE_PREFERENCES = ["cool", "moderate", "warm", "no_preference"] as const;

export const IMPORTANCE_LEVELS = ["flexible", "important", "very_important"] as const;

export const ROOMMATE_GENDERS = ["female", "male", "any"] as const;

/** Keys a user can express a roommate preference for. */
export const PREFERENCE_KEYS = [
  "sleep_time",
  "wakeup_time",
  "cleaning_frequency",
  "smoking_habit",
  "drinking_habit",
  "work_mode",
  "guest_frequency",
  "party_frequency",
  "noise_preference",
  "pet_preference",
  "privacy_preference",
  "temperature_preference",
  "food_preference",
  "roommate_gender",
  "roommate_age_range",
] as const;

export type Gender = (typeof GENDERS)[number];
export type FoodPreference = (typeof FOOD_PREFERENCES)[number];
export type RoomRequirement = (typeof ROOM_REQUIREMENTS)[number];
export type CleaningFrequency = (typeof CLEANING_FREQUENCIES)[number];
export type SmokingHabit = (typeof SMOKING_HABITS)[number];
export type DrinkingHabit = (typeof DRINKING_HABITS)[number];
export type WorkMode = (typeof WORK_MODES)[number];
export type GuestFrequency = (typeof GUEST_FREQUENCIES)[number];
export type PartyFrequency = (typeof PARTY_FREQUENCIES)[number];
export type NoisePreference = (typeof NOISE_PREFERENCES)[number];
export type PetPreference = (typeof PET_PREFERENCES)[number];
export type PrivacyPreference = (typeof PRIVACY_PREFERENCES)[number];
export type TemperaturePreference = (typeof TEMPERATURE_PREFERENCES)[number];
export type ImportanceLevel = (typeof IMPORTANCE_LEVELS)[number];
export type PreferenceKey = (typeof PREFERENCE_KEYS)[number];

export const ACCOUNT_STATUSES = ["active", "suspended", "deactivated"] as const;
export const USER_ROLES = ["user", "listing_manager", "admin"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];
export type UserRole = (typeof USER_ROLES)[number];
