import { API_BASE, apiRequest } from "@/lib/api/client";
import {
  amenitiesResponseSchema,
  enquireResponseSchema,
  listingDetailResponseSchema,
  listingReportResponseSchema,
  listingsResponseSchema,
  uploadImageResponseSchema,
} from "@/schemas/listings";

const BACKEND_ORIGIN = API_BASE.replace(/\/api$/, "");

export function resolveListingImageUrl(imageUrl) {
  if (!imageUrl) return null;
  if (imageUrl.startsWith("/api/")) return `${BACKEND_ORIGIN}${imageUrl}`;
  return imageUrl;
}

export async function getAmenities(signal) {
  const { data } = await apiRequest("/v1/listings/amenities", {
    auth: false,
    schema: amenitiesResponseSchema,
    signal,
  });
  return data.amenities;
}

export async function getListings(filters = {}, signal) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v === undefined || v === null || v === "") continue;
    if (Array.isArray(v)) {
      if (v.length) q.set(k, v.join(","));
    } else {
      q.set(k, String(v));
    }
  }
  const { data } = await apiRequest(`/v1/listings?${q}`, {
    auth: false,
    schema: listingsResponseSchema,
    signal,
  });
  return data;
}

export async function getMyListings(page = 1, limit = 12, signal) {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  const { data } = await apiRequest(`/v1/listings/my-listings?${q}`, {
    schema: listingsResponseSchema,
    signal,
  });
  return data;
}

export async function getListing(listingId, signal) {
  const { data } = await apiRequest(`/v1/listings/${encodeURIComponent(listingId)}`, {
    schema: listingDetailResponseSchema,
    signal,
  });
  return data.listing;
}

export async function createListing(payload) {
  const { data } = await apiRequest("/v1/listings", {
    method: "POST",
    body: payload,
    schema: listingDetailResponseSchema,
  });
  return data.listing;
}

export async function updateListing(listingId, payload) {
  const { data } = await apiRequest(`/v1/listings/${encodeURIComponent(listingId)}`, {
    method: "PUT",
    body: payload,
    schema: listingDetailResponseSchema,
  });
  return data.listing;
}

export async function deleteListing(listingId) {
  await apiRequest(`/v1/listings/${encodeURIComponent(listingId)}`, { method: "DELETE" });
}

export async function uploadListingImage(listingId, file) {
  const form = new FormData();
  form.append("image", file);
  const { data } = await apiRequest(`/v1/listings/${encodeURIComponent(listingId)}/images`, {
    method: "POST",
    body: form,
    schema: uploadImageResponseSchema,
  });
  return data.image;
}

export async function deleteListingImage(listingId, imageId) {
  await apiRequest(`/v1/listings/${encodeURIComponent(listingId)}/images/${encodeURIComponent(imageId)}`, {
    method: "DELETE",
  });
}

export async function reorderListingImages(listingId, imageIds) {
  await apiRequest(`/v1/listings/${encodeURIComponent(listingId)}/images/reorder`, {
    method: "PATCH",
    body: { imageIds },
  });
}

export async function reportListing(listingId, payload) {
  const { data } = await apiRequest(`/v1/listings/${encodeURIComponent(listingId)}/report`, {
    method: "POST",
    body: payload,
    schema: listingReportResponseSchema,
  });
  return data.report;
}

export async function enquireListing(listingId, message) {
  const { data } = await apiRequest(`/v1/listings/${encodeURIComponent(listingId)}/enquire`, {
    method: "POST",
    body: { message },
    schema: enquireResponseSchema,
  });
  return data;
}
