import { ApiError } from "@/lib/api/errors";
import { apiRequest } from "@/lib/api/client";
import { lifestyleEnvelope, preferencesEnvelope, type Lifestyle, type Preference } from "@/schemas/api";
import type { LifestyleCreateRequest, LifestyleUpdateRequest, PreferenceInput } from "@/types/api";

/** Returns null when the user hasn't completed the questionnaire yet (API responds 404). */
export async function getMyLifestyle(): Promise<Lifestyle | null> {
  try {
    const { data } = await apiRequest("/v1/lifestyle/me", { schema: lifestyleEnvelope });
    return data.lifestyle;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** POST /lifestyle — creates the questionnaire or replaces every answer. */
export async function saveLifestyle(payload: LifestyleCreateRequest): Promise<Lifestyle> {
  const { data } = await apiRequest("/v1/lifestyle", { method: "POST", body: payload, schema: lifestyleEnvelope });
  return data.lifestyle;
}

/** PUT /lifestyle/me — partial update of an existing questionnaire. */
export async function updateLifestyle(payload: LifestyleUpdateRequest): Promise<Lifestyle> {
  const { data } = await apiRequest("/v1/lifestyle/me", { method: "PUT", body: payload, schema: lifestyleEnvelope });
  return data.lifestyle;
}

export async function getPreferences(): Promise<Preference[]> {
  const { data } = await apiRequest("/v1/lifestyle/preferences", { schema: preferencesEnvelope });
  return data.preferences;
}

/** Upserts the given preferences by key (atomic on the server). */
export async function savePreferences(preferences: PreferenceInput[]): Promise<Preference[]> {
  const { data } = await apiRequest("/v1/lifestyle/preferences", {
    method: "POST",
    body: { preferences },
    schema: preferencesEnvelope,
  });
  return data.preferences;
}
