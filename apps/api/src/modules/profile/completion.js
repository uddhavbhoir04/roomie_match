"use strict";
/**
 * Profile completion scoring (pure, no I/O).
 * A section counts only when every required field in it is filled.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.COMPLETION_SECTIONS = exports.MIN_PREFERENCES_FOR_COMPLETION = void 0;
exports.calculateCompletion = calculateCompletion;
exports.MIN_PREFERENCES_FOR_COMPLETION = 3;
exports.COMPLETION_SECTIONS = [
    {
        key: "basic_profile",
        label: "Basic profile",
        weight: 25,
        fields: ["age", "gender", "occupation", "foodPreference", "roomRequirement", "moveInDate"],
    },
    { key: "budget", label: "Monthly budget", weight: 15, fields: ["budgetMin", "budgetMax"] },
    { key: "location", label: "Preferred location", weight: 15, fields: ["city", "preferredLocalities"] },
    {
        key: "lifestyle",
        label: "Lifestyle questionnaire",
        weight: 35,
        fields: [
            "sleepTime",
            "wakeUpTime",
            "cleaningFrequency",
            "smokingHabit",
            "drinkingHabit",
            "workMode",
            "guestFrequency",
            "partyFrequency",
            "noisePreference",
            "petPreference",
            "privacyPreference",
        ],
    },
    { key: "preferences", label: "Roommate preferences", weight: 10, fields: ["preferences"] },
];
const isFilled = (value) => value !== null && value !== undefined && value !== "" && !(Array.isArray(value) && value.length === 0);
function calculateCompletion({ values, preferenceCount }) {
    const sections = exports.COMPLETION_SECTIONS.map((section) => {
        const missingFields = section.key === "preferences"
            ? preferenceCount >= exports.MIN_PREFERENCES_FOR_COMPLETION
                ? []
                : ["preferences"]
            : section.fields.filter((field) => !isFilled(values[field]));
        return {
            key: section.key,
            label: section.label,
            weight: section.weight,
            completed: missingFields.length === 0,
            missingFields: [...missingFields],
        };
    });
    return {
        completionPercentage: sections.reduce((sum, s) => sum + (s.completed ? s.weight : 0), 0),
        completedSections: sections.filter((s) => s.completed).map((s) => s.key),
        missingSections: sections.filter((s) => !s.completed).map((s) => s.key),
        sections,
    };
}
