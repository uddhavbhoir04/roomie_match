import { apiRequest } from "@/lib/api/client";
import {
  assistedRequestSingleResponseSchema,
  assistedRequestsListResponseSchema,
  assistedRespondResponseSchema,
} from "@/schemas/recommendations";

export async function createAssistedMatchingRequest(payload) {
  const { data } = await apiRequest("/v1/assisted-matching/requests", {
    method: "POST",
    body: payload,
    schema: assistedRequestSingleResponseSchema,
  });
  return data.request;
}

export async function getMyAssistedMatchingRequests(page = 1, limit = 20, signal) {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  const { data } = await apiRequest(`/v1/assisted-matching/requests/me?${q}`, {
    schema: assistedRequestsListResponseSchema,
    signal,
  });
  return data;
}

export async function respondAssistedMatchingRequest(requestId, decision) {
  const { data } = await apiRequest(
    `/v1/assisted-matching/requests/${encodeURIComponent(requestId)}/respond`,
    {
      method: "POST",
      body: { decision },
      schema: assistedRespondResponseSchema,
    },
  );
  return data;
}
