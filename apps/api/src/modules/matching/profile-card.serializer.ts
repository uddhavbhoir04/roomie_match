/**
 * The only shape in which ANOTHER user's profile leaves the API (discovery, matches,
 * saved profiles). Never includes email, phone, internal ids, verification data,
 * last login, or that user's roommate preferences/dealbreakers.
 */
import type { CompatibilityResult, MatchSubject } from "./matching.types.js";

export interface ProfileCardDto {
  userId: string;
  displayName: string;
  profileImage: string | null;
  age: number | null;
  gender: string | null;
  occupation: string | null;
  /** Only after a mutual match. */
  companyName?: string | null;
  bio: string | null;
  foodPreference: string | null;
  roomRequirement: string | null;
  moveInDate: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  currency: "INR";
  city: string | null;
  preferredLocalities: string[];
  lifestyle: {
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
  } | null;
  compatibility?: CompatibilityResult;
}

/** "Aanya Sharma" → "Aanya S." (first name + last initial). */
export function displayName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "";
  return `${parts[0]} ${parts.at(-1)!.charAt(0).toUpperCase()}.`;
}

export function serializeProfileCard(
  s: MatchSubject,
  { compatibility, matched = false }: { compatibility?: CompatibilityResult; matched?: boolean } = {},
): ProfileCardDto {
  const l = s.lifestyle;
  return {
    userId: s.publicId,
    displayName: displayName(s.fullName),
    profileImage: s.profile.profileImage,
    age: s.profile.age,
    gender: s.profile.gender,
    occupation: s.profile.occupation,
    ...(matched ? { companyName: s.profile.companyName } : {}),
    bio: s.profile.bio,
    foodPreference: s.profile.foodPreference,
    roomRequirement: s.profile.roomRequirement,
    moveInDate: s.profile.moveInDate,
    budgetMin: s.profile.budgetMin,
    budgetMax: s.profile.budgetMax,
    currency: "INR",
    city: s.city,
    preferredLocalities: s.localities,
    lifestyle: l
      ? {
          sleepTime: l.sleepTime,
          wakeUpTime: l.wakeUpTime,
          cleaningFrequency: l.cleaningFrequency,
          smokingHabit: l.smokingHabit,
          drinkingHabit: l.drinkingHabit,
          workMode: l.workMode,
          guestFrequency: l.guestFrequency,
          partyFrequency: l.partyFrequency,
          noisePreference: l.noisePreference,
          petPreference: l.petPreference,
          privacyPreference: l.privacyPreference,
          temperaturePreference: l.temperaturePreference,
          hobbies: l.hobbies,
        }
      : null,
    ...(compatibility ? { compatibility } : {}),
  };
}
