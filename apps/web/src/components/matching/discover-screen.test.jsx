import { router } from "@/test/next-navigation";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_FILTERS } from "@/lib/discovery-filters";
import { card, myProfile, pagination, renderInShell, signedInWithCompleteProfile } from "@/test/matching-fixtures";
import { API, fail, http, ok, server } from "@/test/server";
import { useDiscoveryStore } from "@/store/discovery-store";
import { DiscoverScreen } from "./discover-screen";
function deck(...profiles) {
    server.use(http.get(`${API}/v1/discovery`, () => ok({ profiles, pagination: pagination(profiles.length) })));
}
const topCardName = () => screen.getAllByRole("heading", { level: 2 }).find((h) => h.id.startsWith("card-"))?.textContent;
beforeEach(() => signedInWithCompleteProfile());
describe("Discover screen", () => {
    it("shows the top profile with the server's compatibility and the viewer's location and budget", async () => {
        deck(card(1), card(2));
        renderInShell(<DiscoverScreen />);
        expect(await screen.findByRole("heading", { name: "Rohan D., 26" })).toBeInTheDocument();
        expect(screen.getByText("Find your compatible flatmate.")).toBeInTheDocument();
        expect(screen.getByText(/Mumbai · Andheri, Powai/)).toBeInTheDocument();
        expect(screen.getByText("₹14,000 – ₹22,000 / month")).toBeInTheDocument();
        expect(screen.getByText(/compatible flatmates to review/).textContent).toBe("2 compatible flatmates to review");
        // Score shown exactly as the server computed it (card(1) → 91).
        expect(screen.getAllByRole("img", { name: /91% compatible/ }).length).toBeGreaterThan(0);
        expect(screen.getAllByText("Sleeps 11:00 PM").length).toBeGreaterThan(0);
        // Breakdown, including a null category.
        expect(screen.getAllByRole("meter", { name: "Sleep schedule" })[0]).toHaveAttribute("aria-valuenow", "87");
        expect(screen.getAllByText("Not enough info").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Compatible work routines").length).toBeGreaterThan(0);
        expect(document.body.textContent).not.toMatch(/@example\.com|password/i);
    });
    it("likes with the documented body and shows the next card only after the server confirms", async () => {
        let release;
        const gate = new Promise((r) => (release = r));
        const bodies = [];
        deck(card(1), card(2));
        server.use(http.post(`${API}/v1/discovery/action`, async ({ request }) => {
            bodies.push(await request.json());
            await gate;
            return ok({ action: "LIKE", isMatch: false, match: null }, "Profile liked");
        }));
        const user = userEvent.setup();
        renderInShell(<DiscoverScreen />);
        await screen.findByRole("heading", { name: "Rohan D., 26" });
        await user.click(screen.getByRole("button", { name: "Like Rohan D." }));
        // Pending: same card, buttons disabled, a second tap sends nothing.
        expect(topCardName()).toBe("Rohan D., 26");
        expect(screen.getByRole("button", { name: "Like Rohan D." })).toBeDisabled();
        await user.click(screen.getByRole("button", { name: "Like Rohan D." }));
        await user.keyboard("{ArrowRight}");
        release();
        await waitFor(() => expect(topCardName()).toBe("Meera K., 27"));
        expect(bodies).toEqual([{ targetUserId: card(1).userId, action: "LIKE" }]);
        expect(screen.queryByText("It's a Match!")).not.toBeInTheDocument();
    });
    it("shows the match screen only when the server reports a mutual match", async () => {
        deck(card(1), card(2));
        server.use(http.post(`${API}/v1/discovery/action`, () => ok({ action: "LIKE", isMatch: true, match: { matchId: "9ab0c1d2-0000-4000-8000-000000000001", conversationId: "c0000000-0000-4000-8000-000000000001", compatibilityScore: 91, matchedAt: "2026-12-02T10:00:00.000Z" } }, "It's a match!")));
        const user = userEvent.setup();
        renderInShell(<DiscoverScreen />);
        await user.click(await screen.findByRole("button", { name: "Like Rohan D." }));
        const dialog = await screen.findByRole("dialog");
        expect(within(dialog).getByRole("heading", { name: "It's a Match!" })).toBeInTheDocument();
        expect(within(dialog).getByText("You both think you could make great flatmates.")).toBeInTheDocument();
        expect(within(dialog).getByText("91% compatible with Rohan D.")).toBeInTheDocument();
        expect(within(dialog).getByRole("link", { name: /Message Rohan D\./ })).toHaveAttribute("href", "/chat/c0000000-0000-4000-8000-000000000001");
        expect(within(dialog).getByRole("link", { name: /View match details/ })).toHaveAttribute("href", "/matches/9ab0c1d2-0000-4000-8000-000000000001");
        await user.click(within(dialog).getByRole("button", { name: "Keep discovering" }));
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(topCardName()).toBe("Meera K., 27");
    });
    it("keeps the card and explains the error when an action fails", async () => {
        deck(card(1), card(2));
        server.use(http.post(`${API}/v1/discovery/action`, () => fail(429, "RATE_LIMITED", "Too many requests")));
        const user = userEvent.setup();
        renderInShell(<DiscoverScreen />);
        await user.click(await screen.findByRole("button", { name: "Pass on Rohan D." }));
        expect(await screen.findByText(/moving a little fast/)).toBeInTheDocument();
        expect(topCardName()).toBe("Rohan D., 26");
        expect(screen.getByRole("button", { name: "Pass on Rohan D." })).toBeEnabled();
    });
    it("drops a profile that is no longer available", async () => {
        deck(card(1), card(2));
        server.use(http.post(`${API}/v1/discovery/action`, () => fail(404, "NOT_FOUND", "This profile is not available")));
        const user = userEvent.setup();
        renderInShell(<DiscoverScreen />);
        await user.click(await screen.findByRole("button", { name: "Like Rohan D." }));
        expect(await screen.findByText("This profile is no longer available.")).toBeInTheDocument();
        await waitFor(() => expect(topCardName()).toBe("Meera K., 27"));
    });
    it("supports the keyboard (← pass) and undoing the last pass", async () => {
        const actions = [];
        deck(card(1), card(2));
        server.use(http.post(`${API}/v1/discovery/action`, async ({ request }) => {
            const body = (await request.json());
            actions.push(body.action);
            return ok({ action: body.action, isMatch: false, match: null });
        }));
        const user = userEvent.setup();
        renderInShell(<DiscoverScreen />);
        await screen.findByRole("heading", { name: "Rohan D., 26" });
        await user.keyboard("{ArrowLeft}");
        await waitFor(() => expect(topCardName()).toBe("Meera K., 27"));
        expect(actions).toEqual(["PASS"]);
        await user.click(screen.getByRole("button", { name: /Undo pass on Rohan D\./ }));
        expect(topCardName()).toBe("Rohan D., 26");
    });
    it("saves the current profile", async () => {
        deck(card(1));
        let saved = 0;
        server.use(http.post(`${API}/v1/saved-profiles/:userId`, () => {
            saved++;
            return ok({ savedAt: "2026-12-02T00:00:00.000Z", user: card(1) }, "Profile saved", 201);
        }));
        const user = userEvent.setup();
        renderInShell(<DiscoverScreen />);
        await user.click(await screen.findByRole("button", { name: "Save Rohan D." }));
        expect(await screen.findByRole("button", { name: "Remove Rohan D. from saved" })).toHaveAttribute("aria-pressed", "true");
        expect(saved).toBe(1);
    });
    it("explains when nobody matches, without suggesting changes to non-negotiables", async () => {
        deck();
        renderInShell(<DiscoverScreen />);
        expect(await screen.findByRole("heading", { name: "We couldn't find compatible flatmates right now." })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Expand budget" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Change location" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Relax flexible preferences" })).toBeInTheDocument();
        expect(screen.getByText(/non-negotiables stay exactly as you set them/)).toBeInTheDocument();
    });
    it("offers to reset filters when filters leave no results", async () => {
        useDiscoveryStore.getState().bindOwner("11111111-1111-4111-8111-111111111111");
        useDiscoveryStore.getState().setFilters({ ...DEFAULT_FILTERS, smokingHabit: ["regularly"] });
        deck();
        renderInShell(<DiscoverScreen />);
        expect(await screen.findByRole("heading", { name: "No flatmates match these filters" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Filters, 1 active" })).toBeInTheDocument();
    });
    it("shows an end-of-deck state after the last profile", async () => {
        deck(card(1));
        server.use(http.post(`${API}/v1/discovery/action`, () => ok({ action: "PASS", isMatch: false, match: null })));
        const user = userEvent.setup();
        renderInShell(<DiscoverScreen />);
        await user.click(await screen.findByRole("button", { name: "Pass on Rohan D." }));
        expect(await screen.findByRole("heading", { name: "You've seen everyone for now" })).toBeInTheDocument();
        // A mistaken last pass can still be undone from the end state.
        await user.click(screen.getByRole("button", { name: "Undo pass on Rohan D." }));
        expect(topCardName()).toBe("Rohan D., 26");
        // After a reload (e.g. filters reset) the server has nobody left: still "seen everyone", not "nobody fits".
        await user.click(screen.getByRole("button", { name: "Pass on Rohan D." }));
        deck();
        await user.click(await screen.findByRole("button", { name: /Check again/ }));
        expect(await screen.findByRole("heading", { name: "You've seen everyone for now" })).toBeInTheDocument();
    });
    it("shows a retry when discovery fails to load", async () => {
        server.use(http.get(`${API}/v1/discovery`, () => fail(503, "SERVICE_UNAVAILABLE", "down")));
        renderInShell(<DiscoverScreen />);
        expect(await screen.findByRole("heading", { name: "We couldn't load profiles" })).toBeInTheDocument();
        deck(card(1));
        await userEvent.setup().click(screen.getByRole("button", { name: /Try again/ }));
        expect(await screen.findByRole("heading", { name: "Rohan D., 26" })).toBeInTheDocument();
    });
    it("shows the incomplete-profile warning when the API answers 403 PROFILE_INCOMPLETE", async () => {
        server.use(http.get(`${API}/v1/discovery`, () => fail(403, "PROFILE_INCOMPLETE", "Complete your profile first")));
        renderInShell(<DiscoverScreen />);
        expect(await screen.findByRole("heading", { name: "Finish your profile to start matching" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /Complete my profile/ })).toHaveAttribute("href", "/onboarding");
    });
});
describe("MatchingShell", () => {
    it("redirects users with an incomplete profile to onboarding", async () => {
        signedInWithCompleteProfile(myProfile({ profileCompletionPercentage: 80 }));
        renderInShell(<DiscoverScreen />);
        expect(await screen.findByText("80%")).toBeInTheDocument();
        await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/onboarding"));
        expect(screen.queryByText("Find your compatible flatmate.")).not.toBeInTheDocument();
    });
    it("shows navigation and activity stats", async () => {
        deck(card(1));
        server.use(http.get(`${API}/v1/discovery/stats`, () => ok({ totalLikesReceived: 4, totalMatches: 2, totalProfilesViewed: 9, totalSavedProfiles: 1 })));
        renderInShell(<DiscoverScreen />);
        await screen.findByRole("heading", { name: "Rohan D., 26" });
        expect(screen.getAllByRole("link", { name: "Matches" })[0]).toHaveAttribute("href", "/matches");
        expect(await screen.findByText("Likes received")).toBeInTheDocument();
        expect(screen.getByText("9")).toBeInTheDocument();
    });
});
