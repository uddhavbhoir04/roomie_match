import { apiRequest } from "@/lib/api/client";

/**
 * POST /v1/blocks/:userId — hides both users from each other everywhere
 * (discovery, profiles, saved lists, matches). Idempotent.
 */
export async function blockUser(userId: string): Promise<void> {
  await apiRequest(`/v1/blocks/${encodeURIComponent(userId)}`, { method: "POST" });
}
