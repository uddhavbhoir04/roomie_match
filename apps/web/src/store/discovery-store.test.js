import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_FILTERS } from "@/lib/discovery-filters";
import { card, pagination } from "@/test/matching-fixtures";
import { API, fail, http, ok, server } from "@/test/server";
import { useAuthStore } from "@/store/auth-store";
import { clearDiscoveryState, useDiscoveryStore } from "./discovery-store";
const store = () => useDiscoveryStore.getState();
beforeEach(() => {
    useAuthStore.setState({ status: "authenticated", accessToken: "t" });
    clearDiscoveryState();
    store().bindOwner("viewer-1");
    server.use(http.get(`${API}/v1/saved-profiles`, () => ok({ profiles: [], pagination: pagination(0) })));
});
afterEach(() => useAuthStore.setState({ status: "idle", user: null, accessToken: null }));
describe("discovery store", () => {
    it("loads a deck and reuses it for the same filters (no duplicate fetch)", async () => {
        let calls = 0;
        server.use(http.get(`${API}/v1/discovery`, () => {
            calls++;
            return ok({ profiles: [card(1), card(2)], pagination: pagination(2) });
        }));
        await store().loadDeck();
        await store().loadDeck();
        expect(calls).toBe(1);
        expect(store().deck.status).toBe("ready");
        expect(store().deck.profiles.map((p) => p.displayName)).toEqual(["Rohan D.", "Meera K."]);
    });
    it("refetches when filters change, sending them as query params", async () => {
        const urls = [];
        server.use(http.get(`${API}/v1/discovery`, ({ request }) => {
            urls.push(new URL(request.url).search);
            return ok({ profiles: [], pagination: pagination(0) });
        }));
        await store().loadDeck();
        store().setFilters({ ...DEFAULT_FILTERS, smokingHabit: ["never"] });
        await store().loadDeck();
        expect(urls).toHaveLength(2);
        expect(urls[1]).toContain("smokingHabit=never");
    });
    it("refills from page 1 when low and skips profiles already in the deck or acted on", async () => {
        let call = 0;
        server.use(http.get(`${API}/v1/discovery`, () => {
            call++;
            if (call === 1)
                return ok({ profiles: [card(1), card(2)], pagination: pagination(4) });
            // The server excludes acted-on profiles; card(2) is still pending in the deck.
            return ok({ profiles: [card(2), card(3), card(4)], pagination: pagination(3) });
        }));
        await store().loadDeck();
        store().removeCard(card(1).userId);
        await store().refillIfLow();
        expect(store().deck.profiles.map((p) => p.userId)).toEqual([card(2).userId, card(3).userId, card(4).userId]);
    });
    it("does not refill when the server has nothing new", async () => {
        let calls = 0;
        server.use(http.get(`${API}/v1/discovery`, () => {
            calls++;
            return ok({ profiles: [card(1)], pagination: pagination(1) });
        }));
        await store().loadDeck();
        store().removeCard(card(1).userId);
        await store().refillIfLow();
        expect(calls).toBe(1);
        expect(store().deck.profiles).toEqual([]);
        expect(store().deck.initialTotal).toBe(1);
    });
    it("can put the last passed card back on top", async () => {
        server.use(http.get(`${API}/v1/discovery`, () => ok({ profiles: [card(1), card(2)], pagination: pagination(2) })));
        await store().loadDeck();
        store().removeCard(card(1).userId, { passed: card(1) });
        expect(store().lastPassed?.userId).toBe(card(1).userId);
        store().rewindPass();
        expect(store().deck.profiles[0]?.userId).toBe(card(1).userId);
        expect(store().actedIds[card(1).userId]).toBeUndefined();
        expect(store().lastPassed).toBeNull();
    });
    it("flags an incomplete profile separately from other errors", async () => {
        server.use(http.get(`${API}/v1/discovery`, () => fail(403, "PROFILE_INCOMPLETE", "Complete your profile")));
        await store().loadDeck();
        expect(store().deck.status).toBe("incomplete");
        server.use(http.get(`${API}/v1/discovery`, () => fail(500, "INTERNAL_ERROR", "boom")));
        await store().loadDeck({ force: true });
        expect(store().deck.status).toBe("error");
    });
    it("resets filters and deck when a different user signs in", async () => {
        store().setFilters({ ...DEFAULT_FILTERS, minCompatibility: 80 });
        store().bindOwner("viewer-2");
        expect(store().filters).toEqual(DEFAULT_FILTERS);
        expect(store().deck.status).toBe("idle");
    });
    it("marks already-saved profiles from the saved list", async () => {
        server.use(http.get(`${API}/v1/discovery`, () => ok({ profiles: [card(1)], pagination: pagination(1) })), http.get(`${API}/v1/saved-profiles`, () => ok({ profiles: [{ savedAt: "2026-12-01T00:00:00.000Z", user: card(1) }], pagination: pagination(1) })));
        await store().loadDeck();
        await new Promise((r) => setTimeout(r, 20));
        expect(store().saved[card(1).userId]).toBe(true);
    });
});
