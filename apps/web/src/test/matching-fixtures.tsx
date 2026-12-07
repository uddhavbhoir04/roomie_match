/**
 * TEST-ONLY fictional data in the exact shape of the Phase 3A API (apps/api/README.md).
 * Never imported by application code.
 */
import { render } from "@testing-library/react";
import { MotionGlobalConfig } from "motion/react";

import { MatchingShell } from "@/components/matching/matching-shell";
import { Toaster } from "@/components/ui/sonner";
import type { Compatibility, ProfileCard } from "@/schemas/matching";
import { useAuthStore } from "@/store/auth-store";
import { useDiscoveryStore } from "@/store/discovery-store";

import { API, fail, fakeUser, http, ok, server } from "./server";

// Finish animations instantly so exit/enter transitions don't slow tests down.
MotionGlobalConfig.skipAnimations = true;

export const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const compatibility = (score = 88, overrides: Partial<Compatibility> = {}): Compatibility => ({
  compatibilityScore: score,
  breakdown: {
    sleep: 87,
    cleaning: 75,
    budget: 80,
    smokingDrinking: 100,
    guestsParties: 100,
    workRoutine: 100,
    food: 100,
    pets: 100,
    hobbies: null,
  },
  strengths: ["Compatible smoking and drinking habits", "Compatible work routines"],
  potentialConflicts: ["Doesn't fully match your cleaning preference"],
  explanation: "You share similar smoking & drinking and social habits.",
  missingCategories: ["hobbies"],
  ...overrides,
});

export const card = (n: number, overrides: Partial<ProfileCard> = {}): ProfileCard => ({
  userId: uid(n),
  displayName: ["Rohan D.", "Meera K.", "Kabir S.", "Isha P.", "Dev R."][(n - 1) % 5]!,
  profileImage: null,
  age: 25 + n,
  gender: "male",
  occupation: "Software Engineer",
  bio: "Weekend cook, early riser.",
  foodPreference: "vegetarian",
  roomRequirement: "either",
  moveInDate: "2027-01-15",
  budgetMin: 15000,
  budgetMax: 20000,
  currency: "INR",
  city: "mumbai",
  preferredLocalities: ["andheri", "goregaon"],
  lifestyle: {
    sleepTime: "23:00",
    wakeUpTime: "07:00",
    cleaningFrequency: "daily",
    smokingHabit: "never",
    drinkingHabit: "occasionally",
    workMode: "hybrid",
    guestFrequency: "rarely",
    partyFrequency: "rarely",
    noisePreference: "quiet",
    petPreference: "ok_with_pets",
    privacyPreference: "balanced",
    temperaturePreference: "moderate",
    hobbies: ["gym", "travel", "movies"],
  },
  compatibility: compatibility(92 - n),
  ...overrides,
});

export const pagination = (total: number, page = 1, limit = 20) => ({ page, limit, total, totalPages: Math.ceil(total / limit) });

export const myProfile = (overrides: Record<string, unknown> = {}) => ({
  userId: fakeUser.id,
  fullName: fakeUser.fullName,
  email: fakeUser.email,
  phone: null,
  profileImage: null,
  age: 27,
  gender: "female",
  occupation: "Designer",
  companyName: null,
  bio: null,
  foodPreference: "vegetarian",
  roomRequirement: "either",
  moveInDate: "2027-01-01",
  budgetMin: 14000,
  budgetMax: 22000,
  currency: "INR",
  city: "mumbai",
  preferredLocalities: ["andheri", "powai"],
  latitude: null,
  longitude: null,
  profileCompletionPercentage: 100,
  updatedAt: "2026-12-01T00:00:00.000Z",
  ...overrides,
});

/** Signed-in user, complete profile, empty saved list and stats — override per test with server.use(). */
export function signedInWithCompleteProfile(profile = myProfile()) {
  useAuthStore.setState({ status: "authenticated", user: fakeUser, accessToken: "token" });
  useDiscoveryStore.getState().clear();
  server.use(
    http.get(`${API}/v1/profile/me`, () => ok({ profile })),
    http.get(`${API}/v1/saved-profiles`, () => ok({ profiles: [], pagination: pagination(0, 1, 50) })),
    http.get(`${API}/v1/discovery/stats`, () => ok({ totalLikesReceived: 0, totalMatches: 0, totalProfilesViewed: 0, totalSavedProfiles: 0 })),
    http.get(`${API}/v1/lifestyle/me`, () => fail(404, "NOT_FOUND", "Lifestyle not found")),
    http.get(`${API}/v1/chat/unread-count`, () => ok({ totalUnreadCount: 0 })),
    http.get(`${API}/v1/notifications/unread-count`, () => ok({ unreadCount: 0 })),
  );
}

export function renderInShell(ui: React.ReactNode) {
  return render(
    <>
      <MatchingShell>{ui}</MatchingShell>
      <Toaster />
    </>,
  );
}
