import { describe, expect, it } from "vitest";
import { activeFilterCount, budgetFilterError, DEFAULT_FILTERS, toDiscoveryQuery } from "./discovery-filters";
describe("discovery filters → API query", () => {
    it("sends only pagination for default filters", () => {
        expect(toDiscoveryQuery(DEFAULT_FILTERS, 1, 20)).toBe("page=1&limit=20");
        expect(activeFilterCount(DEFAULT_FILTERS)).toBe(0);
    });
    it("maps every filter to the documented query parameter", () => {
        const q = new URLSearchParams(toDiscoveryQuery({
            locality: "powai",
            minBudget: 12000,
            maxBudget: 20000,
            minCompatibility: 70,
            sleepTime: "early",
            smokingHabit: ["never", "outside_only"],
            drinkingHabit: ["never"],
            workMode: ["remote", "hybrid"],
            petPreference: ["ok_with_pets"],
            sortBy: "newest",
        }, 2, 10));
        expect(Object.fromEntries(q)).toEqual({
            page: "2",
            limit: "10",
            locality: "powai",
            minBudget: "12000",
            maxBudget: "20000",
            minCompatibility: "70",
            sleepTime: "early",
            smokingHabit: "never,outside_only",
            drinkingHabit: "never",
            workMode: "remote,hybrid",
            petPreference: "ok_with_pets",
            sortBy: "newest",
        });
    });
    it("never sends a city (location is always the viewer's own) or a score", () => {
        const q = toDiscoveryQuery({ ...DEFAULT_FILTERS, minCompatibility: 50 });
        expect(q).not.toMatch(/city=|compatibilityScore/);
    });
    it("counts a budget range as one filter and ignores sort order", () => {
        expect(activeFilterCount({ ...DEFAULT_FILTERS, minBudget: 1000, maxBudget: 2000, sortBy: "newest" })).toBe(1);
        expect(activeFilterCount({ ...DEFAULT_FILTERS, smokingHabit: ["never"], minCompatibility: 80 })).toBe(2);
    });
    it("rejects min budget above max, like the API does", () => {
        expect(budgetFilterError({ minBudget: 30000, maxBudget: 20000 })).toMatch(/can't be more/);
        expect(budgetFilterError({ minBudget: 20000, maxBudget: 20000 })).toBeNull();
        expect(budgetFilterError({ minBudget: null, maxBudget: 1 })).toBeNull();
    });
});
