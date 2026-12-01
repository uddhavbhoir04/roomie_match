import type { LifestylePreference, LifestyleProfile } from "../../models/index.js";

/** "23:00:00" → "23:00" */
export const toHHmm = (time: string | null | undefined): string | null => (time ? time.slice(0, 5) : null);
/** "23:00" → "23:00:00" */
export const toSqlTime = (time: string): string => `${time}:00`;

export interface LifestyleDto {
  sleepTime: string | null;
  wakeUpTime: string | null;
  cleaningFrequency: string | null;
  smokingHabit: string | null;
  drinkingHabit: string | null;
  workMode: string | null;
  guestFrequency: string | null;
  partyFrequency: string | null;
  noisePreference: string | null;
  petPreference: string | null;
  privacyPreference: string | null;
  temperaturePreference: string | null;
  hobbies: string[];
  updatedAt: string | null;
}

export function serializeLifestyle(lifestyle: LifestyleProfile): LifestyleDto {
  return {
    sleepTime: toHHmm(lifestyle.sleepTime),
    wakeUpTime: toHHmm(lifestyle.wakeupTime),
    cleaningFrequency: lifestyle.cleaningFrequency ?? null,
    smokingHabit: lifestyle.smokingHabit ?? null,
    drinkingHabit: lifestyle.drinkingHabit ?? null,
    workMode: lifestyle.workMode ?? null,
    guestFrequency: lifestyle.guestFrequency ?? null,
    partyFrequency: lifestyle.partyFrequency ?? null,
    noisePreference: lifestyle.noisePreference ?? null,
    petPreference: lifestyle.petPreference ?? null,
    privacyPreference: lifestyle.privacyPreference ?? null,
    temperaturePreference: lifestyle.temperaturePreference ?? null,
    hobbies: lifestyle.hobbies ?? [],
    updatedAt: lifestyle.updatedAt?.toISOString() ?? null,
  };
}

export interface PreferenceDto {
  preferenceKey: string;
  preferenceValue: unknown;
  importanceLevel: string;
  isNonNegotiable: boolean;
  updatedAt: string | null;
}

export function serializePreference(p: LifestylePreference): PreferenceDto {
  return {
    preferenceKey: p.preferenceKey,
    preferenceValue: p.preferenceValue,
    importanceLevel: p.importanceLevel,
    isNonNegotiable: Boolean(p.isNonNegotiable),
    updatedAt: p.updatedAt?.toISOString() ?? null,
  };
}
