"use strict";
/**
 * Allowed values shared by models, validators and the completion service.
 * Migrations keep their own frozen copies — changing a list here requires a new migration.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.USER_ROLES = exports.ACCOUNT_STATUSES = exports.PREFERENCE_KEYS = exports.ROOMMATE_GENDERS = exports.IMPORTANCE_LEVELS = exports.TEMPERATURE_PREFERENCES = exports.PRIVACY_PREFERENCES = exports.PET_PREFERENCES = exports.NOISE_PREFERENCES = exports.PARTY_FREQUENCIES = exports.GUEST_FREQUENCIES = exports.WORK_MODES = exports.DRINKING_HABITS = exports.SMOKING_HABITS = exports.CLEANING_FREQUENCIES = exports.ROOM_REQUIREMENTS = exports.FOOD_PREFERENCES = exports.GENDERS = void 0;
exports.GENDERS = ["female", "male", "non_binary", "prefer_not_to_say"];
exports.FOOD_PREFERENCES = ["vegetarian", "eggetarian", "non_vegetarian", "vegan", "jain", "no_preference"];
exports.ROOM_REQUIREMENTS = ["looking_for_room", "have_room", "either"];
exports.CLEANING_FREQUENCIES = ["daily", "every_few_days", "weekly", "rarely"];
exports.SMOKING_HABITS = ["never", "outside_only", "occasionally", "regularly"];
exports.DRINKING_HABITS = ["never", "occasionally", "socially", "regularly"];
exports.WORK_MODES = ["office", "hybrid", "remote", "night_shift", "student", "irregular"];
exports.GUEST_FREQUENCIES = ["never", "rarely", "occasionally", "often"];
exports.PARTY_FREQUENCIES = ["never", "rarely", "occasionally", "often"];
exports.NOISE_PREFERENCES = ["quiet", "moderate", "lively"];
exports.PET_PREFERENCES = ["have_pets", "love_pets", "ok_with_pets", "no_pets", "allergic"];
exports.PRIVACY_PREFERENCES = ["very_private", "balanced", "social"];
exports.TEMPERATURE_PREFERENCES = ["cool", "moderate", "warm", "no_preference"];
exports.IMPORTANCE_LEVELS = ["flexible", "important", "very_important"];
exports.ROOMMATE_GENDERS = ["female", "male", "any"];
/** Keys a user can express a roommate preference for. */
exports.PREFERENCE_KEYS = [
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
];
exports.ACCOUNT_STATUSES = ["active", "suspended", "deactivated"];
exports.USER_ROLES = ["user", "listing_manager", "admin", "super_admin"];
