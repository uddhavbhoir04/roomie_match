/**
 * Allowed values — must match apps/api/src/constants/lifestyle.ts and src/config/locations.ts.
 * The backend is the authority; these drive form options and response validation.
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
export type ImportanceLevel = (typeof IMPORTANCE_LEVELS)[number];
export type PreferenceKey = (typeof PREFERENCE_KEYS)[number];

/** Supported cities. Only `mumbai` is accepted by the API today. */
export const CITIES = [
  { value: "mumbai", label: "Mumbai", available: true },
  { value: "pune", label: "Pune", available: false },
  { value: "bengaluru", label: "Bengaluru", available: false },
  { value: "hyderabad", label: "Hyderabad", available: false },
  { value: "delhi-ncr", label: "Delhi NCR", available: false },
] as const;

export const LOCALITIES: Record<string, { value: string; label: string }[]> = {
  mumbai: [
    { value: "andheri", label: "Andheri" },
    { value: "powai", label: "Powai" },
    { value: "bandra", label: "Bandra" },
    { value: "thane", label: "Thane" },
    { value: "navi-mumbai", label: "Navi Mumbai" },
    { value: "goregaon", label: "Goregaon" },
    { value: "malad", label: "Malad" },
    { value: "vile-parle", label: "Vile Parle" },
    { value: "santacruz", label: "Santacruz" },
    { value: "khar", label: "Khar" },
    { value: "juhu", label: "Juhu" },
    { value: "ghatkopar", label: "Ghatkopar" },
    { value: "chembur", label: "Chembur" },
    { value: "kurla", label: "Kurla" },
    { value: "bkc", label: "Bandra Kurla Complex" },
    { value: "lower-parel", label: "Lower Parel" },
    { value: "worli", label: "Worli" },
    { value: "dadar", label: "Dadar" },
    { value: "vashi", label: "Vashi" },
    { value: "kharghar", label: "Kharghar" },
  ],
};
