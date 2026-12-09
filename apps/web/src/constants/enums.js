/**
 * Allowed values — must match apps/api/src/constants/lifestyle.ts and src/config/locations.ts.
 * The backend is the authority; these drive form options and response validation.
 */
export const GENDERS = ["female", "male", "non_binary", "prefer_not_to_say"];
export const FOOD_PREFERENCES = ["vegetarian", "eggetarian", "non_vegetarian", "vegan", "jain", "no_preference"];
export const ROOM_REQUIREMENTS = ["looking_for_room", "have_room", "either"];
export const CLEANING_FREQUENCIES = ["daily", "every_few_days", "weekly", "rarely"];
export const SMOKING_HABITS = ["never", "outside_only", "occasionally", "regularly"];
export const DRINKING_HABITS = ["never", "occasionally", "socially", "regularly"];
export const WORK_MODES = ["office", "hybrid", "remote", "night_shift", "student", "irregular"];
export const GUEST_FREQUENCIES = ["never", "rarely", "occasionally", "often"];
export const PARTY_FREQUENCIES = ["never", "rarely", "occasionally", "often"];
export const NOISE_PREFERENCES = ["quiet", "moderate", "lively"];
export const PET_PREFERENCES = ["have_pets", "love_pets", "ok_with_pets", "no_pets", "allergic"];
export const PRIVACY_PREFERENCES = ["very_private", "balanced", "social"];
export const TEMPERATURE_PREFERENCES = ["cool", "moderate", "warm", "no_preference"];
export const IMPORTANCE_LEVELS = ["flexible", "important", "very_important"];
export const ROOMMATE_GENDERS = ["female", "male", "any"];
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
];
/** Supported cities. Only `mumbai` is accepted by the API today. */
export const CITIES = [
    { value: "mumbai", label: "Mumbai", available: true },
    { value: "pune", label: "Pune", available: false },
    { value: "bengaluru", label: "Bengaluru", available: false },
    { value: "hyderabad", label: "Hyderabad", available: false },
    { value: "delhi-ncr", label: "Delhi NCR", available: false },
];
export const LOCALITIES = {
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
