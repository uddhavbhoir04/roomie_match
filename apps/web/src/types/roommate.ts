/** Lifestyle preference importance — mirrors `lifestyle_preferences.importance` in the DB design. */
export type PreferenceImportance = "flexible" | "important" | "non_negotiable";

export type SleepPattern = "early_bird" | "regular" | "night_owl";

export type CleaningFrequency = "daily" | "every_few_days" | "weekly";

export interface BudgetRange {
  /** Monthly rent share in INR */
  min: number;
  max: number;
}

export interface DemoRoommateProfile {
  id: string;
  /** Always true for landing-page samples. Never represent demo data as real users. */
  isDemo: true;
  name: string;
  age: number;
  occupation: string;
  preferredArea: string;
  avatarSrc: string;
  budget: BudgetRange;
  sleep: { pattern: SleepPattern; bedtime: string };
  cleaning: CleaningFrequency;
  tags: string[];
  /** Illustrative score shown on demo cards (0–100). Not produced by a matching algorithm. */
  sampleCompatibility: number;
}
