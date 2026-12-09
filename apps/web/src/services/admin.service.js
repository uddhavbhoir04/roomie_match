import { API_BASE, apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import {
  adminListingReportsResponseSchema,
  listingDetailResponseSchema,
  listingsResponseSchema,
} from "@/schemas/listings";
import {
  assistedRequestSingleResponseSchema,
  assistedRequestsListResponseSchema,
} from "@/schemas/recommendations";
import {
  adminReportDetailSchema,
  adminReportsListSchema,
  adminUserDetailSchema,
  adminUsersListSchema,
  adminVerificationDetailSchema,
  adminVerificationsListSchema,
} from "@/schemas/trust";
import { useAuthStore } from "@/store/auth-store";

export async function getAdminVerifications({ page = 1, limit = 20, status, signal } = {}) {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) q.set("status", status);
  const { data } = await apiRequest(`/v1/admin/verifications?${q}`, {
    schema: adminVerificationsListSchema,
    signal,
  });
  return data;
}

export async function getAdminVerification(verificationId, signal) {
  const { data } = await apiRequest(`/v1/admin/verifications/${encodeURIComponent(verificationId)}`, {
    schema: adminVerificationDetailSchema,
    signal,
  });
  return data.verification;
}

/** Fetches the private verification document as a Blob using the admin's Bearer token. */
export async function fetchAdminVerificationDocumentBlob(verificationId, signal) {
  const token = useAuthStore.getState().accessToken;
  const res = await fetch(`${API_BASE}/v1/admin/verifications/${encodeURIComponent(verificationId)}/document`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: "include",
    cache: "no-store",
    signal,
  });
  if (!res.ok) {
    throw new ApiError(res.status, "DOCUMENT_FETCH_FAILED", "Could not load verification document");
  }
  return res.blob();
}

export async function reviewVerification(verificationId, { status, reason }) {
  const { data } = await apiRequest(`/v1/admin/verifications/${encodeURIComponent(verificationId)}/review`, {
    method: "PATCH",
    body: { status, reason: reason ?? null },
    schema: adminVerificationDetailSchema,
  });
  return data.verification;
}

export async function getAdminReports({ page = 1, limit = 20, status, signal } = {}) {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) q.set("status", status);
  const { data } = await apiRequest(`/v1/admin/reports?${q}`, {
    schema: adminReportsListSchema,
    signal,
  });
  return data;
}

export async function getAdminReport(reportId, signal) {
  const { data } = await apiRequest(`/v1/admin/reports/${encodeURIComponent(reportId)}`, {
    schema: adminReportDetailSchema,
    signal,
  });
  return data.report;
}

export async function updateAdminReportStatus(reportId, { status, moderationAction, resolutionNotes }) {
  const { data } = await apiRequest(`/v1/admin/reports/${encodeURIComponent(reportId)}/status`, {
    method: "PATCH",
    body: {
      status,
      moderationAction: moderationAction ?? null,
      resolutionNotes: resolutionNotes ?? null,
    },
    schema: adminReportDetailSchema,
  });
  return data.report;
}

export async function getAdminUsers({ page = 1, limit = 20, status, role, search, signal } = {}) {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) q.set("status", status);
  if (role) q.set("role", role);
  if (search) q.set("search", search);
  const { data } = await apiRequest(`/v1/admin/users?${q}`, {
    schema: adminUsersListSchema,
    signal,
  });
  return data;
}

export async function getAdminUser(userId, signal) {
  const { data } = await apiRequest(`/v1/admin/users/${encodeURIComponent(userId)}`, {
    schema: adminUserDetailSchema,
    signal,
  });
  return data.user;
}

export async function updateAdminUserStatus(userId, { status, reason }) {
  const { data } = await apiRequest(`/v1/admin/users/${encodeURIComponent(userId)}/status`, {
    method: "PATCH",
    body: { status, reason: reason ?? null },
    schema: adminUserDetailSchema,
  });
  return data.user;
}

export async function getAdminListings({ page = 1, limit = 20, moderationStatus, status, signal } = {}) {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (moderationStatus) q.set("moderationStatus", moderationStatus);
  if (status) q.set("status", status);
  const { data } = await apiRequest(`/v1/admin/listings?${q}`, {
    schema: listingsResponseSchema,
    signal,
  });
  return data;
}

export async function moderateAdminListing(listingId, { action, reason }) {
  const { data } = await apiRequest(`/v1/admin/listings/${encodeURIComponent(listingId)}/moderation`, {
    method: "PATCH",
    body: { action, reason: reason ?? null },
    schema: listingDetailResponseSchema,
  });
  return data.listing;
}

export async function getAdminListingReports({ page = 1, limit = 20, status, signal } = {}) {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) q.set("status", status);
  const { data } = await apiRequest(`/v1/admin/listing-reports?${q}`, {
    schema: adminListingReportsResponseSchema,
    signal,
  });
  return data;
}

export async function updateAdminListingReportStatus(reportId, { status, resolutionNotes }) {
  await apiRequest(`/v1/admin/listing-reports/${encodeURIComponent(reportId)}/status`, {
    method: "PATCH",
    body: { status, resolutionNotes: resolutionNotes ?? null },
  });
}

export async function getAdminAssistedMatchingRequests({ page = 1, limit = 20, status, city, minBudget, maxBudget, signal } = {}) {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) q.set("status", status);
  if (city) q.set("city", city);
  if (minBudget !== undefined && minBudget !== "") q.set("minBudget", String(minBudget));
  if (maxBudget !== undefined && maxBudget !== "") q.set("maxBudget", String(maxBudget));
  const { data } = await apiRequest(`/v1/admin/assisted-matching/requests?${q}`, {
    schema: assistedRequestsListResponseSchema,
    signal,
  });
  return data;
}

export async function getAdminAssistedMatchingRequest(requestId, signal) {
  const { data } = await apiRequest(`/v1/admin/assisted-matching/requests/${encodeURIComponent(requestId)}`, {
    schema: assistedRequestSingleResponseSchema,
    signal,
  });
  return data.request;
}

export async function updateAdminAssistedMatchingRequest(requestId, payload) {
  const { data } = await apiRequest(`/v1/admin/assisted-matching/requests/${encodeURIComponent(requestId)}`, {
    method: "PATCH",
    body: payload,
    schema: assistedRequestSingleResponseSchema,
  });
  return data.request;
}
