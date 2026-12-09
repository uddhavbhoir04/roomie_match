import { ApiError } from "@/lib/api/errors";
import { apiRequest } from "@/lib/api/client";
import { lifestyleEnvelope, preferencesEnvelope } from "@/schemas/api";
/** Returns null when the user hasn't completed the questionnaire yet (API responds 404). */
export async function getMyLifestyle() {
    try {
        const { data } = await apiRequest("/v1/lifestyle/me", { schema: lifestyleEnvelope });
        return data.lifestyle;
    }
    catch (error) {
        if (error instanceof ApiError && error.status === 404)
            return null;
        throw error;
    }
}
/** POST /lifestyle — creates the questionnaire or replaces every answer. */
export async function saveLifestyle(payload) {
    const { data } = await apiRequest("/v1/lifestyle", { method: "POST", body: payload, schema: lifestyleEnvelope });
    return data.lifestyle;
}
/** PUT /lifestyle/me — partial update of an existing questionnaire. */
export async function updateLifestyle(payload) {
    const { data } = await apiRequest("/v1/lifestyle/me", { method: "PUT", body: payload, schema: lifestyleEnvelope });
    return data.lifestyle;
}
export async function getPreferences() {
    const { data } = await apiRequest("/v1/lifestyle/preferences", { schema: preferencesEnvelope });
    return data.preferences;
}
/** Upserts the given preferences by key (atomic on the server). */
export async function savePreferences(preferences) {
    const { data } = await apiRequest("/v1/lifestyle/preferences", {
        method: "POST",
        body: { preferences },
        schema: preferencesEnvelope,
    });
    return data.preferences;
}
