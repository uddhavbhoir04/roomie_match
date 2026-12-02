/**
 * Hard constraints (pure). A pair that violates any of them is never recommended,
 * in either direction. Missing data on a non-negotiable key is a violation —
 * never assumed compatible.
 */
import { PREFERENCE_KEYS, type PreferenceKey } from "../../constants/lifestyle.js";
import { NON_NEGOTIABLE_TIME_TOLERANCE_MINUTES } from "./matching.config.js";
import type { MatchSubject } from "./matching.types.js";
import { acceptedValues, actualValue, TIME_KEYS, timeDiffMinutes } from "./similarity.js";

export type HardConstraintReason =
  | "different_city"
  | "no_shared_locality"
  | "budget_missing"
  | "budget_no_overlap"
  | "pet_allergy"
  | `missing:${PreferenceKey}`
  | `non_negotiable:${PreferenceKey}`;

export function budgetOverlap(a: MatchSubject, b: MatchSubject): number | null {
  const { budgetMin: aMin, budgetMax: aMax } = a.profile;
  const { budgetMin: bMin, budgetMax: bMax } = b.profile;
  if (aMin == null || aMax == null || bMin == null || bMax == null) return null;
  return Math.min(aMax, bMax) - Math.max(aMin, bMin);
}

/** Does `other`'s actual value satisfy `owner`'s preference for `key`? null = other's value unknown. */
export function satisfiesPreference(owner: MatchSubject, other: MatchSubject, key: PreferenceKey): boolean | null {
  const pref = owner.preferences[key];
  if (!pref) return true;
  const actual = actualValue(other, key);
  if (actual === null || actual === undefined) return null;

  if (key === "roommate_age_range") {
    const range = pref.value as { min: number; max: number };
    return typeof actual === "number" && actual >= range.min && actual <= range.max;
  }
  const accepted = acceptedValues(pref.value);
  if (key === "roommate_gender") return accepted.includes("any") || accepted.includes(String(actual));
  if (TIME_KEYS.has(key)) {
    return accepted.some((t) => timeDiffMinutes(t, String(actual)) <= NON_NEGOTIABLE_TIME_TOLERANCE_MINUTES);
  }
  // Someone with no temperature preference is fine with any setting.
  if (key === "temperature_preference" && actual === "no_preference") return true;
  return accepted.includes(String(actual));
}

/** Checks `owner`'s non-negotiables against `other`. */
function nonNegotiableViolations(owner: MatchSubject, other: MatchSubject): HardConstraintReason[] {
  const reasons: HardConstraintReason[] = [];
  for (const key of PREFERENCE_KEYS) {
    const pref = owner.preferences[key];
    if (!pref?.nonNegotiable) continue;
    const ok = satisfiesPreference(owner, other, key);
    if (ok === null) reasons.push(`missing:${key}`);
    else if (!ok) reasons.push(`non_negotiable:${key}`);
  }
  return reasons;
}

/** All hard-constraint violations for the pair (both directions). Empty = compatible. */
export function hardConstraintViolations(a: MatchSubject, b: MatchSubject): HardConstraintReason[] {
  const reasons: HardConstraintReason[] = [];

  if (!a.city || !b.city || a.city !== b.city) reasons.push("different_city");
  const shared = a.localities.some((l) => b.localities.includes(l));
  if (!shared) reasons.push("no_shared_locality");

  const overlap = budgetOverlap(a, b);
  if (overlap === null) reasons.push("budget_missing");
  else if (overlap < 0) reasons.push("budget_no_overlap");

  const pa = a.lifestyle?.petPreference;
  const pb = b.lifestyle?.petPreference;
  if ((pa === "have_pets" && pb === "allergic") || (pa === "allergic" && pb === "have_pets")) {
    reasons.push("pet_allergy");
  }

  reasons.push(...nonNegotiableViolations(a, b), ...nonNegotiableViolations(b, a));
  return reasons;
}

export const isHardCompatible = (a: MatchSubject, b: MatchSubject) => hardConstraintViolations(a, b).length === 0;
