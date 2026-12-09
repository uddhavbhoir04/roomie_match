import "@/test/next-navigation";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminAssistedMatchingScreen } from "@/components/admin/admin-assisted-matching-screen";
import { AssistedMatchingScreen } from "./assisted-matching-screen";
import { CompatibilityDetailScreen } from "./compatibility-detail-screen";
import { RecommendationsScreen } from "./recommendations-screen";
import { useAuthStore } from "@/store/auth-store";
import { card, pagination, renderInShell, signedInWithCompleteProfile, uid } from "@/test/matching-fixtures";
import { API, fakeUser, http, ok, server } from "@/test/server";

const BREAKDOWN = {
  sleep: 95,
  cleaning: 90,
  budget: 88,
  location: 100,
  smokingDrinking: 100,
  guestsParties: 80,
  workRoutine: 85,
  moveIn: 100,
  food: 85,
  pets: 90,
  privacy: 70,
  hobbies: 50,
};

function makeRecommendation(overrides = {}) {
  const n = overrides.num ?? 40;
  const profile = card(n, {
    displayName: "Meera K.",
    age: 25,
    occupation: "UX Designer",
    city: "mumbai",
    preferredLocalities: ["powai", "andheri"],
    budgetMin: 14000,
    budgetMax: 20000,
    moveInDate: "2027-01-15",
    isIdentityVerified: true,
    ...overrides.profile,
  });
  return {
    profile,
    compatibilityScore: 91,
    breakdown: BREAKDOWN,
    strengths: ["Similar sleep schedules", "Your budgets line up well", "You prefer the same area"],
    potentialConflicts: ["Few shared interests"],
    locationCompatibility: { score: 100, status: "EXACT", sharedLocalities: ["powai"], distanceKm: null },
    budgetCompatibility: { score: 88, overlapMin: 14000, overlapMax: 18000, overlapAmount: 4000, comparable: true },
    moveInCompatibility: { score: 100, status: "ALIGNED", daysApart: 3 },
    explanation: "You share similar sleeping and cleaning habits.",
    feedback: null,
    ...overrides,
  };
}

describe("Phase 7B Smart Recommendations & Assisted Matching", () => {
  it("renders /recommendations, filters, likes, saves, and submits NOT_RELEVANT feedback", async () => {
    signedInWithCompleteProfile();
    const targetId = uid(40);
    const queries = [];
    let feedbackBody = null;

    server.use(
      http.get(`${API}/v1/recommendations`, ({ request }) => {
        queries.push(new URL(request.url).searchParams.toString());
        return ok({
          recommendations: [makeRecommendation({ num: 40 })],
          pagination: pagination(1, 1, 12),
        });
      }),
      http.post(`${API}/v1/recommendations/feedback`, async ({ request }) => {
        feedbackBody = await request.json();
        return ok({
          targetUserId: targetId,
          feedback: feedbackBody.feedback,
          reason: feedbackBody.reason ?? null,
          updatedAt: "2026-12-09T10:00:00.000Z",
        });
      }),
      http.post(`${API}/v1/saved-profiles/${targetId}`, () =>
        ok({ savedAt: "2026-12-09T10:00:00.000Z", user: card(40) }),
      ),
      http.post(`${API}/v1/discovery/action`, () =>
        ok({ action: "LIKE", isMatch: false, match: null }),
      ),
    );

    renderInShell(<RecommendationsScreen />);

    expect(await screen.findByText(/Meera K\., 25/)).toBeInTheDocument();
    expect(screen.getByText("91%")).toBeInTheDocument();
    expect(screen.getByText("Similar sleep schedules")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /filters/i }));
    await user.type(screen.getByLabelText(/locality/i), "powai");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(queries.some((q) => q.includes("locality=powai"))).toBe(true);
    });

    await user.click(screen.getByRole("button", { name: /mark meera k\. not relevant/i }));
    await user.click(await screen.findByRole("button", { name: /submit feedback/i }));

    await waitFor(() => {
      expect(feedbackBody).toEqual({
        targetUserId: targetId,
        feedback: "NOT_RELEVANT",
        reason: "LOCATION_TOO_FAR",
      });
    });

    await user.click(screen.getByRole("button", { name: /^save$/i }));
    expect(await screen.findByRole("button", { name: /^saved$/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^like$/i }));
    await waitFor(() => {
      expect(screen.queryByText(/Meera K\., 25/)).not.toBeInTheDocument();
    });
  });

  it("renders /recommendations/[userId] with 12-category breakdown and hard conflict warning", async () => {
    signedInWithCompleteProfile();
    const targetId = uid(41);

    server.use(
      http.get(`${API}/v1/recommendations/${targetId}/compatibility`, () =>
        ok({
          targetUserId: targetId,
          profile: card(41, { displayName: "Vikram S.", age: 29 }),
          compatibilityScore: 76,
          isEligible: false,
          hardConflicts: ["non_negotiable:smoking_habit"],
          breakdown: BREAKDOWN,
          locationCompatibility: { score: 100, status: "EXACT", sharedLocalities: ["powai"], distanceKm: null },
          budgetCompatibility: { score: 88, overlapMin: 14000, overlapMax: 18000, overlapAmount: 4000, comparable: true },
          moveInCompatibility: { score: 100, status: "ALIGNED", daysApart: 3 },
          strengths: ["Similar sleep schedules"],
          potentialConflicts: ["Different smoking or drinking habits"],
          explanation: "High overlap in routine, but smoking preference conflicts.",
          missingCategories: [],
        }),
      ),
    );

    renderInShell(<CompatibilityDetailScreen userId={targetId} />);

    expect(await screen.findByText(/Vikram S\., 29/)).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/non-negotiable/i);
    expect(screen.getByText("Privacy")).toBeInTheDocument();
    expect(screen.getAllByText("Move-in date").length).toBeGreaterThanOrEqual(1);
  });

  it("renders /assisted-matching, submits a request, and accepts a suggestion", async () => {
    signedInWithCompleteProfile();
    const reqId = uid(70);
    const suggested = card(71, { displayName: "Ananya R.", age: 26 });

    server.use(
      http.get(`${API}/v1/assisted-matching/requests/me`, () =>
        ok({
          requests: [
            {
              requestId: reqId,
              status: "SUGGESTED",
              preferredCity: "mumbai",
              preferredLocalities: ["powai"],
              budgetMin: 14000,
              budgetMax: 20000,
              moveInDate: "2027-01-10",
              notes: "Looking for quiet flatmate",
              requesterDecision: "PENDING",
              suggestedUserDecision: "PENDING",
              requester: card(1),
              suggestedUser: suggested,
              compatibility: {
                compatibilityScore: 92,
                isEligible: true,
                explanation: "Strong alignment on sleep and cleanliness.",
              },
              reviewedAt: "2026-12-09T10:00:00.000Z",
              createdAt: "2026-12-09T09:00:00.000Z",
              updatedAt: "2026-12-09T10:00:00.000Z",
            },
          ],
          pagination: pagination(1, 1, 20),
        }),
      ),
      http.post(`${API}/v1/assisted-matching/requests`, () =>
        ok(
          {
            request: {
              requestId: uid(72),
              status: "REQUESTED",
              preferredCity: "mumbai",
              preferredLocalities: ["bandra"],
              budgetMin: 15000,
              budgetMax: 22000,
              moveInDate: null,
              notes: "Need vegetarian flatmate",
              requesterDecision: "PENDING",
              suggestedUserDecision: "PENDING",
              requester: card(1),
              suggestedUser: null,
              compatibility: null,
              reviewedAt: null,
              createdAt: "2026-12-09T11:00:00.000Z",
              updatedAt: "2026-12-09T11:00:00.000Z",
            },
          },
          201,
        ),
      ),
      http.post(`${API}/v1/assisted-matching/requests/${reqId}/respond`, () =>
        ok({
          request: {
            requestId: reqId,
            status: "ACCEPTED",
            preferredCity: "mumbai",
            preferredLocalities: ["powai"],
            budgetMin: 14000,
            budgetMax: 20000,
            moveInDate: "2027-01-10",
            notes: "Looking for quiet flatmate",
            requesterDecision: "ACCEPTED",
            suggestedUserDecision: "ACCEPTED",
            requester: card(1),
            suggestedUser: suggested,
            compatibility: {
              compatibilityScore: 92,
              isEligible: true,
              explanation: "Strong alignment on sleep and cleanliness.",
            },
            reviewedAt: "2026-12-09T10:00:00.000Z",
            createdAt: "2026-12-09T09:00:00.000Z",
            updatedAt: "2026-12-09T10:05:00.000Z",
          },
          requiresMutualLike: true,
        }),
      ),
    );

    renderInShell(<AssistedMatchingScreen />);

    expect(await screen.findByText(/Ananya R\., 26/)).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /^accept$/i }));
    expect(await screen.findByText("Accepted")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/roommate requirements/i), "Need vegetarian flatmate");
    await user.click(screen.getByRole("button", { name: /submit request/i }));
    expect(await screen.findByText("Need vegetarian flatmate")).toBeInTheDocument();
  });

  it("denies non-admin users on /admin/assisted-matching and allows admin suggestions", async () => {
    signedInWithCompleteProfile();
    const { unmount } = renderInShell(
      <AdminShell>
        <AdminAssistedMatchingScreen />
      </AdminShell>,
    );
    expect(await screen.findByText(/Access denied/i)).toBeInTheDocument();
    unmount();

    const reqId = uid(80);
    const sugId = uid(81);
    useAuthStore.setState({
      status: "authenticated",
      user: { ...fakeUser, role: "admin" },
      accessToken: "token",
    });

    server.use(
      http.get(`${API}/v1/admin/assisted-matching/requests`, () =>
        ok({
          requests: [
            {
              requestId: reqId,
              status: "REQUESTED",
              preferredCity: "mumbai",
              preferredLocalities: ["powai"],
              budgetMin: 12000,
              budgetMax: 18000,
              moveInDate: null,
              notes: "Looking for clean roommate",
              adminNotes: null,
              requesterDecision: "PENDING",
              suggestedUserDecision: "PENDING",
              requester: card(1, { displayName: "Aanya S." }),
              suggestedUser: null,
              compatibility: null,
              reviewedAt: null,
              createdAt: "2026-12-09T09:00:00.000Z",
              updatedAt: "2026-12-09T09:00:00.000Z",
            },
          ],
          pagination: pagination(1, 1, 20),
        }),
      ),
      http.patch(`${API}/v1/admin/assisted-matching/requests/${reqId}`, async ({ request }) => {
        const body = await request.json();
        expect(body.suggestedUserId).toBe(sugId);
        return ok({
          request: {
            requestId: reqId,
            status: "SUGGESTED",
            preferredCity: "mumbai",
            preferredLocalities: ["powai"],
            budgetMin: 12000,
            budgetMax: 18000,
            moveInDate: null,
            notes: "Looking for clean roommate",
            adminNotes: body.adminNotes,
            requesterDecision: "PENDING",
            suggestedUserDecision: "PENDING",
            requester: card(1, { displayName: "Aanya S." }),
            suggestedUser: card(81, { displayName: "Rohan D." }),
            compatibility: { compatibilityScore: 88, isEligible: true, explanation: "Compatible." },
            reviewedAt: "2026-12-09T10:00:00.000Z",
            createdAt: "2026-12-09T09:00:00.000Z",
            updatedAt: "2026-12-09T10:00:00.000Z",
          },
        });
      }),
    );

    renderInShell(
      <AdminShell>
        <AdminAssistedMatchingScreen />
      </AdminShell>,
    );

    expect(await screen.findByText(/Requester: Aanya S\./)).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /review & suggest/i }));
    await user.selectOptions(await screen.findByLabelText(/^status$/i), "SUGGESTED");
    await user.type(screen.getByLabelText(/suggested user id/i), sugId);
    await user.click(screen.getByRole("button", { name: /save update/i }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});
