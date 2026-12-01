import { apiRequest } from "@/lib/api/client";
import { completionSchema, profileEnvelope, type Completion, type Profile } from "@/schemas/api";
import type { ProfileUpdateRequest } from "@/types/api";

export async function getMyProfile(): Promise<Profile> {
  const { data } = await apiRequest("/v1/profile/me", { schema: profileEnvelope });
  return data.profile;
}

/** POST /profile — full onboarding submit (all core fields required by the API). */
export async function submitProfile(payload: ProfileUpdateRequest): Promise<Profile> {
  const { data } = await apiRequest("/v1/profile", { method: "POST", body: payload, schema: profileEnvelope });
  return data.profile;
}

/** PUT /profile/me — partial update. */
export async function updateMyProfile(payload: ProfileUpdateRequest): Promise<Profile> {
  const { data } = await apiRequest("/v1/profile/me", { method: "PUT", body: payload, schema: profileEnvelope });
  return data.profile;
}

export async function getCompletion(): Promise<Completion> {
  const { data } = await apiRequest("/v1/profile/completion", { schema: completionSchema });
  return data;
}
