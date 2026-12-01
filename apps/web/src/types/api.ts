/** Request payloads (contract: apps/api/README.md). Response types are inferred in schemas/api.ts. */
import type { ImportanceLevel, PreferenceKey } from "@/constants/enums";
import type { Lifestyle, PreferenceValue, Profile } from "@/schemas/api";

export type { Completion, Lifestyle, Preference, Profile, SectionKey, Session, User } from "@/schemas/api";

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone?: string | null;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

type ProfileWritable = Omit<Profile, "userId" | "email" | "phone" | "currency" | "profileCompletionPercentage" | "updatedAt">;

/** PUT /profile/me — any subset; optional text fields may be null to clear. */
export type ProfileUpdateRequest = Partial<ProfileWritable>;

type LifestyleCore = Omit<Lifestyle, "updatedAt" | "hobbies" | "temperaturePreference">;
/** POST /lifestyle — the 11 core answers required; temperaturePreference/hobbies optional and nullable. */
export type LifestyleCreateRequest = { [K in keyof LifestyleCore]: NonNullable<LifestyleCore[K]> } & {
  temperaturePreference?: Lifestyle["temperaturePreference"];
  hobbies?: string[] | null;
};
export type LifestyleUpdateRequest = Partial<LifestyleCreateRequest>;

export interface PreferenceInput {
  preferenceKey: PreferenceKey;
  preferenceValue: PreferenceValue;
  importanceLevel: ImportanceLevel;
  isNonNegotiable: boolean;
}
