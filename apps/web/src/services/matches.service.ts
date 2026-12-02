import { apiRequest } from "@/lib/api/client";
import {
  matchDetailSchema,
  matchListSchema,
  unmatchSchema,
  type MatchDetail,
  type MatchSummary,
} from "@/schemas/matching";

export type MatchStatusFilter = "active" | "all";

/** GET /v1/matches — newest first. */
export async function getMatches(page = 1, limit = 12, status: MatchStatusFilter = "active", signal?: AbortSignal) {
  const q = new URLSearchParams({ page: String(page), limit: String(limit), status });
  const { data } = await apiRequest(`/v1/matches?${q}`, { schema: matchListSchema, signal });
  return data;
}

/** GET /v1/matches/:matchId — 404 for matches you aren't part of, or that were blocked. */
export async function getMatch(matchId: string, signal?: AbortSignal): Promise<MatchDetail> {
  const { data } = await apiRequest(`/v1/matches/${encodeURIComponent(matchId)}`, { schema: matchDetailSchema, signal });
  return data.match;
}

/** DELETE /v1/matches/:matchId — sets the match to `unmatched` (idempotent). */
export async function unmatch(matchId: string): Promise<MatchSummary> {
  const { data } = await apiRequest(`/v1/matches/${encodeURIComponent(matchId)}`, { method: "DELETE", schema: unmatchSchema });
  return data.match;
}
