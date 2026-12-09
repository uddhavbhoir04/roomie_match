import { safeNextPath } from "@/lib/validation";
import { getCompletion } from "@/services/profile.service";
export const ROUTES = {
    home: "/",
    login: "/login",
    register: "/register",
    forgotPassword: "/forgot-password",
    onboarding: "/onboarding",
    profile: "/profile",
    editProfile: "/profile/edit",
    editLifestyle: "/profile/lifestyle",
    discover: "/discover",
    discoverFilters: "/discover/filters",
    matches: "/matches",
    chat: "/chat",
    notifications: "/notifications",
    saved: "/saved-profiles",
    verifyEmail: "/verify-email",
    verification: "/verification",
    safety: "/safety",
    admin: "/admin",
    adminUsers: "/admin/users",
    adminVerifications: "/admin/verifications",
    adminReports: "/admin/reports",
    adminListings: "/admin/listings",
    adminAssistedMatching: "/admin/assisted-matching",
    recommendations: "/recommendations",
    assistedMatching: "/assisted-matching",
    discoverProperties: "/discover-properties",
    createListing: "/create-listing",
    myListings: "/my-listings",
    savedListings: "/saved-listings",
};
export const profileRoute = (userId) => `/discover/profile/${encodeURIComponent(userId)}`;
export const matchRoute = (matchId) => `/matches/${encodeURIComponent(matchId)}`;
export const chatRoute = (conversationId) => `/chat/${encodeURIComponent(conversationId)}`;
export const propertyRoute = (listingId) => `/properties/${encodeURIComponent(listingId)}`;
export const recommendationDetailRoute = (userId) => `/recommendations/${encodeURIComponent(userId)}`;
export const adminUserRoute = (userId) => `/admin/users/${encodeURIComponent(userId)}`;
export const adminReportRoute = (reportId) => `/admin/reports/${encodeURIComponent(reportId)}`;
/** Where signed-in users with a complete profile land. */
export const HOME_ROUTE = ROUTES.discover;
export const loginUrl = (next) => next && safeNextPath(next) ? `${ROUTES.login}?next=${encodeURIComponent(next)}` : ROUTES.login;
/** After login/registration: honour a safe ?next, else route by profile completion. */
export async function resolvePostAuthRoute(next) {
    const safe = safeNextPath(next);
    if (safe)
        return safe;
    try {
        const completion = await getCompletion();
        return completion.completionPercentage >= 100 ? HOME_ROUTE : ROUTES.onboarding;
    }
    catch {
        return ROUTES.onboarding;
    }
}
