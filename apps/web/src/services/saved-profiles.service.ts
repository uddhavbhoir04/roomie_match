import { apiRequest } from "@/lib/api/client";
import { saveResponseSchema, savedListSchema, type SavedItem } from "@/schemas/matching";

/** POST /v1/saved-profiles/:userId — idempotent (201 new, 200 already saved). */
export async function saveProfile(userId: string): Promise<SavedItem> {
  const { data } = await apiRequest(`/v1/saved-profiles/${encodeURIComponent(userId)}`, {
    method: "POST",
    schema: saveResponseSchema,
  });
  return data;
}

/** GET /v1/saved-profiles — newest first; hidden users (blocked, deactivated, incomplete) are left out by the API. */
export async function getSavedProfiles(page = 1, limit = 12, signal?: AbortSignal) {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  const { data } = await apiRequest(`/v1/saved-profiles?${q}`, { schema: savedListSchema, signal });
  return data;
}

/** DELETE /v1/saved-profiles/:userId — 404 if it wasn't saved. */
export async function removeSavedProfile(userId: string): Promise<void> {
  await apiRequest(`/v1/saved-profiles/${encodeURIComponent(userId)}`, { method: "DELETE" });
}
