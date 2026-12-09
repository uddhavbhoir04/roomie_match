import { apiRequest } from "@/lib/api/client";
import { savedListingsResponseSchema } from "@/schemas/listings";

export async function getSavedListings(page = 1, limit = 12, signal) {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  const { data } = await apiRequest(`/v1/saved-listings?${q}`, {
    schema: savedListingsResponseSchema,
    signal,
  });
  return data;
}

export async function saveListing(listingId) {
  await apiRequest(`/v1/saved-listings/${encodeURIComponent(listingId)}`, { method: "POST" });
}

export async function unsaveListing(listingId) {
  await apiRequest(`/v1/saved-listings/${encodeURIComponent(listingId)}`, { method: "DELETE" });
}
