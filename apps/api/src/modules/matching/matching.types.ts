import type {
  CleaningFrequency,
  DrinkingHabit,
  FoodPreference,
  Gender,
  GuestFrequency,
  ImportanceLevel,
  NoisePreference,
  PartyFrequency,
  PetPreference,
  PreferenceKey,
  PrivacyPreference,
  RoomRequirement,
  SmokingHabit,
  TemperaturePreference,
  WorkMode,
} from "../../constants/lifestyle.js";
import type { PreferenceValue } from "../../models/lifestyle-preference.js";

export interface SubjectPreference {
  value: PreferenceValue;
  importance: ImportanceLevel;
  nonNegotiable: boolean;
}

/**
 * Everything the matching engine knows about one user.
 * Built only on the server from stored data (see subjects.repository.ts).
 */
export interface MatchSubject {
  userId: number;
  publicId: string;
  fullName: string;
  createdAt: Date;
  profile: {
    profileImage: string | null;
    age: number | null;
    gender: Gender | null;
    occupation: string | null;
    companyName: string | null;
    bio: string | null;
    foodPreference: FoodPreference | null;
    roomRequirement: RoomRequirement | null;
    moveInDate: string | null;
    budgetMin: number | null;
    budgetMax: number | null;
    completion: number;
  };
  city: string | null;
  localities: string[];
  lifestyle: {
    /** "HH:mm" */
    sleepTime: string | null;
    wakeUpTime: string | null;
    cleaningFrequency: CleaningFrequency | null;
    smokingHabit: SmokingHabit | null;
    drinkingHabit: DrinkingHabit | null;
    workMode: WorkMode | null;
    guestFrequency: GuestFrequency | null;
    partyFrequency: PartyFrequency | null;
    noisePreference: NoisePreference | null;
    petPreference: PetPreference | null;
    privacyPreference: PrivacyPreference | null;
    temperaturePreference: TemperaturePreference | null;
    hobbies: string[];
  } | null;
  preferences: Partial<Record<PreferenceKey, SubjectPreference>>;
}

export type CategoryKey =
  | "sleep"
  | "cleaning"
  | "budget"
  | "smokingDrinking"
  | "guestsParties"
  | "workRoutine"
  | "food"
  | "pets"
  | "hobbies";

export interface CompatibilityResult {
  /** 0–100, server-computed. */
  compatibilityScore: number;
  /** Per-category 0–100, or null when either user is missing the data. */
  breakdown: Record<CategoryKey, number | null>;
  strengths: string[];
  potentialConflicts: string[];
  explanation: string;
  /** Categories that couldn't be scored; each counted as a neutral 50. */
  missingCategories: CategoryKey[];
}
