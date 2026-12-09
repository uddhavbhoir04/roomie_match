import { router } from "@/test/next-navigation";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { card, compatibility, pagination, renderInShell, signedInWithCompleteProfile, uid } from "@/test/matching-fixtures";
import { API, fail, http, ok, server } from "@/test/server";
import { useDiscoveryStore } from "@/store/discovery-store";
import { FiltersForm } from "./filters-form";
import { MatchDetailScreen } from "./match-detail-screen";
import { MatchesScreen } from "./matches-screen";
import { ProfileView } from "./profile-view";
import { SavedScreen } from "./saved-screen";
beforeEach(() => signedInWithCompleteProfile());
const MATCH_ID = "9ab0c1d2-0000-4000-8000-000000000001";
const matchSummary = (overrides = {}) => ({
    matchId: MATCH_ID,
    status: "active",
    compatibilityScoreAtMatch: 88,
    matchedAt: "2026-12-02T10:00:00.000Z",
    endedAt: null,
    endedByMe: null,
    ...overrides,
});
describe("Full profile page", () => {
    const detail = (overrides = {}) => ({ profile: card(1), myAction: null, isSaved: false, matchId: null, ...overrides });
    it("shows profile details, compatibility and shared interests, never contact details", async () => {
        server.use(http.get(`${API}/v1/discovery/profiles/:id`, () => ok(detail())), http.get(`${API}/v1/lifestyle/me`, () => ok({ lifestyle: { ...card(9).lifestyle, hobbies: ["travel", "chess"], updatedAt: null } })));
        renderInShell(<ProfileView userId={uid(1)}/>);
        expect(await screen.findByRole("heading", { level: 1, name: "Rohan D., 26" })).toBeInTheDocument();
        expect(screen.getByText("Weekend cook, early riser.")).toBeInTheDocument();
        expect(screen.getByText("Andheri, Goregaon · Mumbai")).toBeInTheDocument();
        expect(screen.getByText("₹15,000 – ₹20,000 / month")).toBeInTheDocument();
        expect(screen.getAllByText("Why you match").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Potential differences").length).toBeGreaterThan(0);
        expect(await screen.findByText("(shared interest)")).toBeInTheDocument();
        expect(screen.getByText("Travel").textContent).toContain("shared interest");
        expect(document.body.textContent).not.toMatch(/@|\+91/);
    });
    it("likes from the profile and reflects the server's answer", async () => {
        server.use(http.get(`${API}/v1/discovery/profiles/:id`, () => ok(detail())), http.post(`${API}/v1/discovery/action`, () => ok({ action: "LIKE", isMatch: false, match: null })));
        const user = userEvent.setup();
        renderInShell(<ProfileView userId={uid(1)}/>);
        await user.click(await screen.findByRole("button", { name: "Like Rohan D." }));
        expect(await screen.findByText(/You liked Rohan D\. — if they like you back/)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Like Rohan D." })).toBeDisabled();
    });
    it("links to the match when already matched (no like/pass)", async () => {
        server.use(http.get(`${API}/v1/discovery/profiles/:id`, () => ok(detail({ myAction: "LIKE", matchId: MATCH_ID }))));
        renderInShell(<ProfileView userId={uid(1)}/>);
        expect(await screen.findByRole("link", { name: /View match/ })).toHaveAttribute("href", `/matches/${MATCH_ID}`);
        expect(screen.queryByRole("button", { name: "Like Rohan D." })).not.toBeInTheDocument();
    });
    it("shows the uniform not-available state for a 404", async () => {
        server.use(http.get(`${API}/v1/discovery/profiles/:id`, () => fail(404, "NOT_FOUND", "This profile is not available")));
        renderInShell(<ProfileView userId={uid(1)}/>);
        expect(await screen.findByRole("heading", { name: "This profile is not available" })).toBeInTheDocument();
    });
    it("blocks after confirmation and leaves the page", async () => {
        let blocked = 0;
        server.use(http.get(`${API}/v1/discovery/profiles/:id`, () => ok(detail())), http.post(`${API}/v1/users/:id/block`, () => {
            blocked++;
            return ok(null, "User blocked", 201);
        }));
        const user = userEvent.setup();
        renderInShell(<ProfileView userId={uid(1)}/>);
        await user.click(await screen.findByRole("button", { name: "Block" }));
        const dialog = await screen.findByRole("dialog");
        expect(blocked).toBe(0);
        await user.click(within(dialog).getByRole("button", { name: "Block Rohan D." }));
        await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/discover"));
        expect(blocked).toBe(1);
    });
    it("submits a confidential safety report", async () => {
        let reported = false;
        server.use(http.get(`${API}/v1/discovery/profiles/:id`, () => ok(detail())), http.post(`${API}/v1/users/:id/report`, () => {
            reported = true;
            return ok({ report: { reportId: uid(99), reason: "INAPPROPRIATE_BEHAVIOUR", status: "open", createdAt: "2026-12-07T00:00:00.000Z" } }, "Report submitted", 201);
        }));
        const user = userEvent.setup();
        renderInShell(<ProfileView userId={uid(1)}/>);
        await user.click(await screen.findByRole("button", { name: "Report" }));
        const dialog = await screen.findByRole("dialog");
        expect(within(dialog).getByRole("heading", { name: "Report Rohan D." })).toBeInTheDocument();
        await user.type(within(dialog).getByLabelText("Details"), "Sent inappropriate messages in chat.");
        await user.click(within(dialog).getByRole("button", { name: "Submit report" }));
        await waitFor(() => expect(reported).toBe(true));
    });
});
describe("Matches page", () => {
    it("lists matches with snapshot score and date, linking to details", async () => {
        server.use(http.get(`${API}/v1/matches`, () => ok({ matches: [{ ...matchSummary(), user: card(1, { companyName: "Acme" }) }], pagination: pagination(1, 1, 12) })));
        renderInShell(<MatchesScreen />);
        expect(await screen.findByRole("link", { name: "Rohan D., 26" })).toHaveAttribute("href", `/matches/${MATCH_ID}`);
        expect(screen.getByRole("img", { name: /88% compatible when you matched/ })).toBeInTheDocument();
        expect(screen.getByText(/Matched 2 Dec 2026/)).toBeInTheDocument();
    });
    it("shows an empty state", async () => {
        server.use(http.get(`${API}/v1/matches`, () => ok({ matches: [], pagination: pagination(0, 1, 12) })));
        renderInShell(<MatchesScreen />);
        expect(await screen.findByRole("heading", { name: "No matches yet" })).toBeInTheDocument();
    });
    it("loads more pages without duplicates", async () => {
        server.use(http.get(`${API}/v1/matches`, ({ request }) => {
            const page = Number(new URL(request.url).searchParams.get("page"));
            const items = page === 1 ? [1, 2] : [2, 3];
            return ok({
                matches: items.map((n) => ({ ...matchSummary({ matchId: uid(100 + n) }), user: card(n) })),
                pagination: { page, limit: 2, total: 3, totalPages: 2 },
            });
        }));
        const user = userEvent.setup();
        renderInShell(<MatchesScreen />);
        await user.click(await screen.findByRole("button", { name: "Load more matches" }));
        await waitFor(() => expect(screen.getAllByRole("link", { name: /View match/ })).toHaveLength(3));
        expect(screen.queryByRole("button", { name: "Load more matches" })).not.toBeInTheDocument();
    });
    it("shows an error with retry", async () => {
        server.use(http.get(`${API}/v1/matches`, () => fail(500, "INTERNAL_ERROR", "boom")));
        renderInShell(<MatchesScreen />);
        expect(await screen.findByRole("heading", { name: "We couldn't load your matches" })).toBeInTheDocument();
    });
});
describe("Match detail page", () => {
    it("shows the match, links to conversation, and unmatches after confirmation", async () => {
        const convId = uid(300);
        server.use(http.get(`${API}/v1/matches/:id`, () => ok({ match: { ...matchSummary({ conversationId: convId }), compatibility: compatibility(86), user: card(1, { companyName: "Acme Labs" }) } })), http.delete(`${API}/v1/matches/:id`, () => ok({ match: matchSummary({ conversationId: convId, status: "unmatched", endedAt: "2026-12-02T11:00:00.000Z", endedByMe: true }) })));
        const user = userEvent.setup();
        renderInShell(<MatchDetailScreen matchId={MATCH_ID}/>);
        expect(await screen.findByRole("heading", { level: 1, name: "Rohan D., 26" })).toBeInTheDocument();
        expect(screen.getByText("Acme Labs")).toBeInTheDocument();
        expect(screen.getByText(/88% compatible at the time/)).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /Open conversation/ })).toHaveAttribute("href", `/chat/${convId}`);
        await user.click(screen.getByRole("button", { name: "Unmatch" }));
        await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Unmatch" }));
        expect(await screen.findByText("You unmatched")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Unmatch" })).not.toBeInTheDocument();
    });
    it("shows not found for someone else's match", async () => {
        server.use(http.get(`${API}/v1/matches/:id`, () => fail(404, "NOT_FOUND", "Match not found")));
        renderInShell(<MatchDetailScreen matchId={MATCH_ID}/>);
        expect(await screen.findByRole("heading", { name: "Match not found" })).toBeInTheDocument();
    });
});
describe("Saved profiles page", () => {
    const savedList = (...ns) => http.get(`${API}/v1/saved-profiles`, () => ok({ profiles: ns.map((n) => ({ savedAt: "2026-12-01T09:00:00.000Z", user: card(n) })), pagination: pagination(ns.length, 1, 12) }));
    it("lists saved profiles, removes one and likes another", async () => {
        let deleted = "";
        server.use(savedList(1, 2), http.delete(`${API}/v1/saved-profiles/:id`, ({ params }) => {
            deleted = String(params.id);
            return ok(null, "Saved profile removed");
        }), http.post(`${API}/v1/discovery/action`, () => ok({ action: "LIKE", isMatch: false, match: null })));
        const user = userEvent.setup();
        renderInShell(<SavedScreen />);
        expect(await screen.findByRole("link", { name: "Rohan D., 26" })).toHaveAttribute("href", `/discover/profile/${uid(1)}`);
        await user.click(screen.getByRole("button", { name: "Remove Rohan D. from saved" }));
        await waitFor(() => expect(screen.queryByRole("link", { name: "Rohan D., 26" })).not.toBeInTheDocument());
        expect(deleted).toBe(uid(1));
        await user.click(screen.getByRole("button", { name: "Like Meera K." }));
        expect(await screen.findByText("Liked", { selector: "[data-slot=badge]" })).toBeInTheDocument();
    });
    it("opens the match screen when liking a saved profile creates a match", async () => {
        server.use(savedList(1), http.post(`${API}/v1/discovery/action`, () => ok({ action: "LIKE", isMatch: true, match: { matchId: MATCH_ID, compatibilityScore: 91, matchedAt: "2026-12-02T10:00:00.000Z" } })));
        const user = userEvent.setup();
        renderInShell(<SavedScreen />);
        await user.click(await screen.findByRole("button", { name: "Like Rohan D." }));
        expect(await screen.findByRole("heading", { name: "It's a Match!" })).toBeInTheDocument();
    });
    it("shows an empty state", async () => {
        server.use(savedList());
        renderInShell(<SavedScreen />);
        expect(await screen.findByRole("heading", { name: "Nothing saved yet" })).toBeInTheDocument();
    });
});
describe("Filters page", () => {
    it("applies filters to the store and returns to discover", async () => {
        const user = userEvent.setup();
        renderInShell(<FiltersForm />);
        await screen.findByRole("heading", { name: "Filters" });
        await user.selectOptions(screen.getByLabelText("Neighbourhood"), "powai");
        await user.click(within(screen.getAllByRole("group", { name: "Smoking" })[0]).getByText("Never"));
        await user.click(screen.getByRole("radio", { name: "70%+" }));
        expect(screen.getByText("3 active")).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Apply filters" }));
        const f = useDiscoveryStore.getState().filters;
        expect(f.locality).toBe("powai");
        expect(f.smokingHabit).toEqual(["never"]);
        expect(f.minCompatibility).toBe(70);
        expect(router.push).toHaveBeenCalledWith("/discover");
    });
    it("blocks an inverted budget range and can reset everything", async () => {
        const user = userEvent.setup();
        renderInShell(<FiltersForm />);
        await user.type(await screen.findByLabelText("Minimum"), "30000");
        await user.type(screen.getByLabelText("Maximum"), "10000");
        expect(screen.getByText("Minimum budget can't be more than the maximum.")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Apply filters" })).toBeDisabled();
        await user.click(screen.getByRole("button", { name: "Reset" }));
        expect(screen.getByText("No filters")).toBeInTheDocument();
    });
});
