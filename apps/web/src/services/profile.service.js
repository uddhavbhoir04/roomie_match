import { apiRequest } from "@/lib/api/client";
import { completionSchema, profileEnvelope } from "@/schemas/api";
export async function getMyProfile() {
    const { data } = await apiRequest("/v1/profile/me", { schema: profileEnvelope });
    return data.profile;
}
/** POST /profile — full onboarding submit (all core fields required by the API). */
export async function submitProfile(payload) {
    const { data } = await apiRequest("/v1/profile", { method: "POST", body: payload, schema: profileEnvelope });
    return data.profile;
}
/** PUT /profile/me — partial update. */
export async function updateMyProfile(payload) {
    const { data } = await apiRequest("/v1/profile/me", { method: "PUT", body: payload, schema: profileEnvelope });
    return data.profile;
}
export async function getCompletion() {
    const { data } = await apiRequest("/v1/profile/completion", { schema: completionSchema });
    return data;
}
