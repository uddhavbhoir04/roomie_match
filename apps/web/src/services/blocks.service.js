import { apiRequest } from "@/lib/api/client";
import { blockedUsersListSchema, reportResponseSchema, } from "@/schemas/chat";
/**
 * POST /v1/users/:userId/block — hides both users from each other everywhere
 * (discovery, profiles, saved lists, matches, chat). Idempotent.
 */
export async function blockUser(userId) {
    await apiRequest(`/v1/users/${encodeURIComponent(userId)}/block`, { method: "POST" });
}
/** DELETE /v1/users/:userId/block — removes an active block (ended matches remain ended). */
export async function unblockUser(userId) {
    await apiRequest(`/v1/users/${encodeURIComponent(userId)}/block`, { method: "DELETE" });
}
/** GET /v1/users/blocked — lists users blocked by the authenticated user. */
export async function getBlockedUsers(signal) {
    const { data } = await apiRequest("/v1/users/blocked", { schema: blockedUsersListSchema, signal });
    return data.blocks;
}
/** POST /v1/users/:userId/report — files a safety report (reporter identity is never exposed). */
export async function reportUser(userId, payload) {
    const { data } = await apiRequest(`/v1/users/${encodeURIComponent(userId)}/report`, {
        method: "POST",
        body: payload,
        schema: reportResponseSchema,
    });
    return data.report;
}
