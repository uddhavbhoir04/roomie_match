/**
 * Profile completion scoring (pure, no I/O).
 * A section counts only when every required field in it is filled.
 */

export const MIN_PREFERENCES_FOR_COMPLETION = 3;

export const COMPLETION_SECTIONS = [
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
] as const;

export type SectionKey = (typeof COMPLETION_SECTIONS)[number]["key"];

export interface CompletionInput {
  /** Flat bag of camelCase field values from profile, location and lifestyle. */
  values: Record<string, unknown>;
  preferenceCount: number;
}

export interface CompletionResult {
  completionPercentage: number;
  completedSections: SectionKey[];
  missingSections: SectionKey[];
  sections: Array<{
    key: SectionKey;
    label: string;
    weight: number;
    completed: boolean;
    missingFields: string[];
  }>;
}

const isFilled = (value: unknown) =>
  value !== null && value !== undefined && value !== "" && !(Array.isArray(value) && value.length === 0);

export function calculateCompletion({ values, preferenceCount }: CompletionInput): CompletionResult {
  const sections = COMPLETION_SECTIONS.map((section) => {
    const missingFields =
      section.key === "preferences"
        ? preferenceCount >= MIN_PREFERENCES_FOR_COMPLETION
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
