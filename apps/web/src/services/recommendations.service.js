import { apiRequest } from "@/lib/api/client";
import {
  compatibilityDetailResponseSchema,
  feedbackResponseSchema,
  recommendationsResponseSchema,
} from "@/schemas/recommendations";

export async function getRecommendations(filters = {}, page = 1, limit = 12, signal) {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      q.set(key, String(value).trim());
    }
  }
  const { data } = await apiRequest(`/v1/recommendations?${q}`, {
    schema: recommendationsResponseSchema,
    signal,
  });
  return data;
}

export async function getCompatibilityDetails(userId, signal) {
  const { data } = await apiRequest(
    `/v1/recommendations/${encodeURIComponent(userId)}/compatibility`,
    {
      schema: compatibilityDetailResponseSchema,
      signal,
    },
  );
  return data;
}

export async function submitRecommendationFeedback({ targetUserId, feedback, reason = null }) {
  const { data } = await apiRequest("/v1/recommendations/feedback", {
    method: "POST",
    body: { targetUserId, feedback, reason },
    schema: feedbackResponseSchema,
  });
  return data;
}
