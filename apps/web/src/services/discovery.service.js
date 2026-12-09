import { apiRequest } from "@/lib/api/client";
import { toDiscoveryQuery } from "@/lib/discovery-filters";
import { actionResponseSchema, discoveryResponseSchema, profileDetailSchema, statsSchema, } from "@/schemas/matching";
/** GET /v1/discovery — compatible profiles, scored by the server. */
export async function getDiscovery(filters, page = 1, limit = 20, signal) {
    const { data } = await apiRequest(`/v1/discovery?${toDiscoveryQuery(filters, page, limit)}`, {
        schema: discoveryResponseSchema,
        signal,
    });
    return data;
}
/** GET /v1/discovery/profiles/:userId — one profile plus your state with them. Records a profile view. */
export async function getDiscoveryProfile(userId, signal) {
    const { data } = await apiRequest(`/v1/discovery/profiles/${encodeURIComponent(userId)}`, {
        schema: profileDetailSchema,
        signal,
    });
    return data;
}
/** POST /v1/discovery/action — LIKE or PASS. A match is only ever reported when the server says so. */
export async function sendDiscoveryAction(targetUserId, action) {
    const { data } = await apiRequest("/v1/discovery/action", {
        method: "POST",
        body: { targetUserId, action },
        schema: actionResponseSchema,
    });
    return data;
}
/** GET /v1/discovery/stats */
export async function getDiscoveryStats(signal) {
    const { data } = await apiRequest("/v1/discovery/stats", { schema: statsSchema, signal });
    return data;
}
