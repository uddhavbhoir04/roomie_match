/**
 * Attribute access and value similarity (pure). Each preference key maps to the
 * other person's ACTUAL value — a preference is compared to a habit, never to
 * the preferring user's own habit.
 */
import type { PreferenceKey } from "../../constants/lifestyle.js";
import { ORDINAL_SCALES, SIMILARITY_MATRICES, TIME_DIFF_SCORES } from "./matching.config.js";
import type { MatchSubject } from "./matching.types.js";

/** Keys whose value is a time of day ("HH:mm"). */
export const TIME_KEYS = new Set<PreferenceKey>(["sleep_time", "wakeup_time"]);

/** The subject's own (actual) value for a key, or null when unknown. */
export function actualValue(s: MatchSubject, key: PreferenceKey): string | number | null {
  const l = s.lifestyle;
  switch (key) {
    case "sleep_time":
      return l?.sleepTime ?? null;
    case "wakeup_time":
      return l?.wakeUpTime ?? null;
    case "cleaning_frequency":
      return l?.cleaningFrequency ?? null;
    case "smoking_habit":
      return l?.smokingHabit ?? null;
    case "drinking_habit":
      return l?.drinkingHabit ?? null;
    case "work_mode":
      return l?.workMode ?? null;
    case "guest_frequency":
      return l?.guestFrequency ?? null;
    case "party_frequency":
      return l?.partyFrequency ?? null;
    case "noise_preference":
      return l?.noisePreference ?? null;
    case "pet_preference":
      return l?.petPreference ?? null;
    case "privacy_preference":
      return l?.privacyPreference ?? null;
    case "temperature_preference":
      return l?.temperaturePreference ?? null;
    case "food_preference":
      return s.profile.foodPreference;
    case "roommate_gender":
      return s.profile.gender;
    case "roommate_age_range":
      return s.profile.age;
  }
}

/** Minutes after midnight for "HH:mm" (or "HH:mm:ss"). */
export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/** Shortest distance between two times of day, across midnight (0–720). */
export function timeDiffMinutes(a: string, b: string): number {
  const d = Math.abs(toMinutes(a) - toMinutes(b)) % 1440;
  return Math.min(d, 1440 - d);
}

export function timeScore(a: string, b: string): number {
  const diff = timeDiffMinutes(a, b);
  for (const [max, score] of TIME_DIFF_SCORES) if (diff <= max) return score;
  return 0;
}

const pairKey = (a: string, b: string) => `${a}|${b}`;

/** Similarity of two values for a key, 0–100. */
export function valueSimilarity(key: PreferenceKey, a: string, b: string): number {
  if (TIME_KEYS.has(key)) return timeScore(a, b);
  if (a === b) return 100;

  const scale = (ORDINAL_SCALES as Record<string, { order: readonly string[]; steps: readonly number[] }>)[key];
  if (scale) {
    const ia = scale.order.indexOf(a);
    const ib = scale.order.indexOf(b);
    if (ia === -1 || ib === -1) return 0;
    return scale.steps[Math.abs(ia - ib)] ?? 0;
  }

  const matrix = (SIMILARITY_MATRICES as Record<string, Record<string, number>>)[key];
  if (matrix) return matrix[pairKey(a, b)] ?? matrix[pairKey(b, a)] ?? 0;

  return 0;
}

/** Normalises a preference value to a list of acceptable values (strings only). */
export function acceptedValues(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === "string");
  return [];
}
