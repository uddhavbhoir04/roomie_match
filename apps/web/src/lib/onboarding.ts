import { PREFERENCE_META } from "@/constants/options";
import type { Lifestyle, Preference, Profile } from "@/schemas/api";
import type { BasicInfoValues, InterestsValues, LocationBudgetValues, PreferenceDraft } from "@/schemas/onboarding";
import type { OnboardingAnswers } from "@/store/onboarding-store";
import type { LifestyleCreateRequest, PreferenceInput, ProfileUpdateRequest } from "@/types/api";

export const ONBOARDING_STEPS = [
  { step: 1, key: "basic", title: "About you", description: "The basics flatmates want to know. You can change these later." },
  { step: 2, key: "location", title: "Location & budget", description: "Where you'd like to live and what you can spend each month." },
  { step: 3, key: "routine", title: "Sleep & daily routine", description: "Different schedules are the #1 cause of flatmate friction." },
  { step: 4, key: "habits", title: "Cleanliness & habits", description: "Be honest. It helps us find someone who lives the way you do." },
  { step: 5, key: "interests", title: "Lifestyle & interests", description: "Pets, privacy and what you love doing at home." },
  { step: 6, key: "boundaries", title: "What matters most", description: "Tell us how important each habit is in a roommate." },
  { step: 7, key: "review", title: "Review your profile", description: "Check everything looks right, then finish." },
] as const;

export const TOTAL_STEPS = ONBOARDING_STEPS.length;

const undef = <T,>(v: T | null | undefined): T | undefined => (v === null ? undefined : v);

/** Drops undefined keys so server gaps never overwrite a form's own defaults (e.g. city = "mumbai"). */
function compact<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>;
}

/** Server state → partial step answers (used to resume and to prefill forms). */
export function answersFromServer(profile: Profile, lifestyle: Lifestyle | null, preferences: Preference[]): OnboardingAnswers {
  const answers: OnboardingAnswers = {
    basic: compact({
      age: undef(profile.age),
      gender: undef(profile.gender),
      occupation: profile.occupation ?? undefined,
      companyName: profile.companyName ?? "",
      bio: profile.bio ?? "",
      foodPreference: undef(profile.foodPreference),
    }),
    location: compact({
      city: profile.city ?? undefined,
      preferredLocalities: profile.preferredLocalities,
      budgetMin: undef(profile.budgetMin),
      budgetMax: undef(profile.budgetMax),
      moveInDate: profile.moveInDate ?? undefined,
      roomRequirement: undef(profile.roomRequirement),
    }),
  };
  if (lifestyle) {
    answers.routine = compact({
      sleepTime: undef(lifestyle.sleepTime),
      wakeUpTime: undef(lifestyle.wakeUpTime),
      workMode: undef(lifestyle.workMode),
      noisePreference: undef(lifestyle.noisePreference),
    });
    answers.habits = compact({
      cleaningFrequency: undef(lifestyle.cleaningFrequency),
      smokingHabit: undef(lifestyle.smokingHabit),
      drinkingHabit: undef(lifestyle.drinkingHabit),
      guestFrequency: undef(lifestyle.guestFrequency),
      partyFrequency: undef(lifestyle.partyFrequency),
    });
    answers.interests = compact({
      petPreference: undef(lifestyle.petPreference),
      privacyPreference: undef(lifestyle.privacyPreference),
      hobbies: lifestyle.hobbies,
      temperaturePreference: lifestyle.temperaturePreference,
    });
  }
  if (preferences.length) {
    answers.boundaries = { preferences: buildPreferenceDrafts(answers, preferences, profile.age) };
  }
  return answers;
}

/* ---------------- payload builders ---------------- */

export function basicToPayload(v: BasicInfoValues): ProfileUpdateRequest {
  return {
    age: v.age,
    gender: v.gender,
    occupation: v.occupation.trim(),
    companyName: v.companyName.trim() || null,
    bio: v.bio.trim() || null,
    foodPreference: v.foodPreference,
  };
}

export function locationToPayload(v: LocationBudgetValues): ProfileUpdateRequest {
  return {
    city: v.city,
    preferredLocalities: v.preferredLocalities,
    budgetMin: v.budgetMin,
    budgetMax: v.budgetMax,
    moveInDate: v.moveInDate,
    roomRequirement: v.roomRequirement,
  };
}

export function interestsToPayload(v: InterestsValues) {
  return {
    petPreference: v.petPreference,
    privacyPreference: v.privacyPreference,
    hobbies: v.hobbies,
    temperaturePreference: v.temperaturePreference,
  };
}

/** Steps 3–5 → POST /lifestyle. Returns null if any step is incomplete. */
export function lifestyleCreatePayload(answers: OnboardingAnswers): LifestyleCreateRequest | null {
  const r = answers.routine;
  const h = answers.habits;
  const i = answers.interests;
  if (
    !r?.sleepTime || !r.wakeUpTime || !r.workMode || !r.noisePreference ||
    !h?.cleaningFrequency || !h.smokingHabit || !h.drinkingHabit || !h.guestFrequency || !h.partyFrequency ||
    !i?.petPreference || !i.privacyPreference
  ) {
    return null;
  }
  return {
    sleepTime: r.sleepTime,
    wakeUpTime: r.wakeUpTime,
    workMode: r.workMode,
    noisePreference: r.noisePreference,
    cleaningFrequency: h.cleaningFrequency,
    smokingHabit: h.smokingHabit,
    drinkingHabit: h.drinkingHabit,
    guestFrequency: h.guestFrequency,
    partyFrequency: h.partyFrequency,
    petPreference: i.petPreference,
    privacyPreference: i.privacyPreference,
    hobbies: i.hobbies ?? [],
    temperaturePreference: i.temperaturePreference ?? null,
  };
}

/* ---------------- roommate preferences ---------------- */

/** Keys suggested (enabled) for new users so the step starts useful. */
const SUGGESTED: string[] = ["sleep_time", "cleaning_frequency", "smoking_habit"];

const clampAge = (n: number) => Math.min(99, Math.max(18, n));

/** The user's own answer for a key — the default "acceptable" value. */
function ownValue(key: string, answers: OnboardingAnswers, age: number | null | undefined): PreferenceDraft["value"] {
  const r = answers.routine ?? {};
  const h = answers.habits ?? {};
  const i = answers.interests ?? {};
  const b = answers.basic ?? {};
  const one = (v: string | null | undefined) => (v ? [v] : []);
  switch (key) {
    case "sleep_time":
      return r.sleepTime ?? "23:00";
    case "wakeup_time":
      return r.wakeUpTime ?? "07:00";
    case "cleaning_frequency":
      return one(h.cleaningFrequency);
    case "smoking_habit":
      return h.smokingHabit ? [h.smokingHabit] : ["never"];
    case "drinking_habit":
      return one(h.drinkingHabit);
    case "guest_frequency":
      return one(h.guestFrequency);
    case "party_frequency":
      return one(h.partyFrequency);
    case "noise_preference":
      return one(r.noisePreference);
    case "pet_preference":
      return one(i.petPreference);
    case "privacy_preference":
      return one(i.privacyPreference);
    case "work_mode":
      return one(r.workMode);
    case "food_preference":
      return one(b.foodPreference);
    case "roommate_gender":
      return "any";
    case "roommate_age_range": {
      const a = age ?? b.age ?? 25;
      return { min: clampAge(a - 4), max: clampAge(a + 6) };
    }
    default:
      return [];
  }
}

/** One draft per supported preference: saved values first, then the user's own answers as defaults. */
export function buildPreferenceDrafts(
  answers: OnboardingAnswers,
  saved: Preference[],
  age?: number | null,
): PreferenceDraft[] {
  return PREFERENCE_META.map((meta) => {
    const existing = saved.find((p) => p.preferenceKey === meta.key);
    if (existing) {
      let value: PreferenceDraft["value"] = existing.preferenceValue;
      if (meta.kind === "choice" && typeof value === "string") value = [value];
      return {
        key: meta.key,
        enabled: true,
        value,
        importanceLevel: existing.importanceLevel,
        isNonNegotiable: existing.isNonNegotiable,
      };
    }
    return {
      key: meta.key,
      enabled: saved.length === 0 && SUGGESTED.includes(meta.key),
      value: ownValue(meta.key, answers, age),
      importanceLevel: "important",
      isNonNegotiable: false,
    };
  });
}

/** Enabled drafts → POST /lifestyle/preferences payload. Single-item lists are sent as plain values. */
export function draftsToPayload(drafts: PreferenceDraft[]): PreferenceInput[] {
  return drafts
    .filter((d) => d.enabled)
    .map((d) => ({
      preferenceKey: d.key,
      preferenceValue: Array.isArray(d.value) && d.value.length === 1 ? d.value[0]! : d.value,
      importanceLevel: d.importanceLevel,
      isNonNegotiable: d.isNonNegotiable,
    }));
}

/** Completion sections → the onboarding step that fixes them. */
export const SECTION_STEP: Record<string, number> = {
  basic_profile: 1,
  budget: 2,
  location: 2,
  lifestyle: 3,
  preferences: 6,
};
