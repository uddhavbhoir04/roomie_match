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
} as const;

export const profileRoute = (userId: string) => `/discover/profile/${encodeURIComponent(userId)}`;
export const matchRoute = (matchId: string) => `/matches/${encodeURIComponent(matchId)}`;
export const chatRoute = (conversationId: string) => `/chat/${encodeURIComponent(conversationId)}`;

/** Where signed-in users with a complete profile land. */
export const HOME_ROUTE = ROUTES.discover;

export const loginUrl = (next?: string) =>
  next && safeNextPath(next) ? `${ROUTES.login}?next=${encodeURIComponent(next)}` : ROUTES.login;

/** After login/registration: honour a safe ?next, else route by profile completion. */
export async function resolvePostAuthRoute(next?: string | null): Promise<string> {
  const safe = safeNextPath(next);
  if (safe) return safe;
  try {
    const completion = await getCompletion();
    return completion.completionPercentage >= 100 ? HOME_ROUTE : ROUTES.onboarding;
  } catch {
    return ROUTES.onboarding;
  }
}
