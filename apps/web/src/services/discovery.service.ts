import { apiRequest } from "@/lib/api/client";
import { toDiscoveryQuery, type DiscoveryFilters } from "@/lib/discovery-filters";
import {
  actionResponseSchema,
  discoveryResponseSchema,
  profileDetailSchema,
  statsSchema,
  type ActionResult,
  type DiscoveryAction,
  type DiscoveryResponse,
  type DiscoveryStats,
  type ProfileDetail,
} from "@/schemas/matching";

/** GET /v1/discovery — compatible profiles, scored by the server. */
export async function getDiscovery(filters: DiscoveryFilters, page = 1, limit = 20, signal?: AbortSignal): Promise<DiscoveryResponse> {
  const { data } = await apiRequest(`/v1/discovery?${toDiscoveryQuery(filters, page, limit)}`, {
    schema: discoveryResponseSchema,
    signal,
  });
  return data;
}

/** GET /v1/discovery/profiles/:userId — one profile plus your state with them. Records a profile view. */
export async function getDiscoveryProfile(userId: string, signal?: AbortSignal): Promise<ProfileDetail> {
  const { data } = await apiRequest(`/v1/discovery/profiles/${encodeURIComponent(userId)}`, {
    schema: profileDetailSchema,
    signal,
  });
  return data;
}

/** POST /v1/discovery/action — LIKE or PASS. A match is only ever reported when the server says so. */
export async function sendDiscoveryAction(targetUserId: string, action: DiscoveryAction): Promise<ActionResult> {
  const { data } = await apiRequest("/v1/discovery/action", {
    method: "POST",
    body: { targetUserId, action },
    schema: actionResponseSchema,
  });
  return data;
}

/** GET /v1/discovery/stats */
export async function getDiscoveryStats(signal?: AbortSignal): Promise<DiscoveryStats> {
  const { data } = await apiRequest("/v1/discovery/stats", { schema: statsSchema, signal });
  return data;
}
