"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const index_js_1 = require("../src/models/index.js");
const helpers_js_1 = require("./helpers.js");
(0, vitest_1.describe)("GET /api/v1/discovery — access", () => {
    (0, vitest_1.it)("requires authentication", async () => {
        const res = await (0, helpers_js_1.api)().get("/api/v1/discovery");
        (0, vitest_1.expect)(res.status).toBe(401);
        (0, vitest_1.expect)(res.body.code).toBe("AUTH_TOKEN_MISSING");
    });
    (0, vitest_1.it)("requires a complete profile", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        const res = await (0, helpers_js_1.api)().get("/api/v1/discovery").set((0, helpers_js_1.bearer)(token));
        (0, vitest_1.expect)(res.status).toBe(403);
        (0, vitest_1.expect)(res.body.code).toBe("PROFILE_INCOMPLETE");
    });
    (0, vitest_1.it)("returns compatible profiles with pagination, excluding the current user", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const other = await (0, helpers_js_1.onboardedUser)({ fullName: "Riya Kapoor" });
        const res = await (0, helpers_js_1.discover)(me);
        (0, vitest_1.expect)(res.status).toBe(200);
        (0, vitest_1.expect)(res.body.message).toBe("Discovery profiles fetched successfully");
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(res)).toEqual([other.publicId]);
        (0, vitest_1.expect)(res.body.data.pagination).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });
        const card = res.body.data.profiles[0];
        (0, vitest_1.expect)(card.displayName).toBe("Riya K.");
        (0, vitest_1.expect)(card.compatibility.compatibilityScore).toBe(100);
        (0, vitest_1.expect)(Object.keys(card.compatibility.breakdown)).toHaveLength(9);
        (0, vitest_1.expect)(card.compatibility.explanation).toMatch(/You share similar/);
    });
    (0, vitest_1.it)("never exposes contact details, internal ids, preferences or secrets", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const other = await (0, helpers_js_1.onboardedUser)({ profile: { companyName: "Hidden Corp" } });
        const res = await (0, helpers_js_1.discover)(me);
        const json = JSON.stringify(res.body);
        (0, helpers_js_1.expectNoSecrets)(res.body);
        (0, vitest_1.expect)(json).not.toContain(other.email);
        (0, vitest_1.expect)(json).not.toContain(other.phone);
        (0, vitest_1.expect)(json).not.toContain("Hidden Corp"); // company only after a match
        const card = res.body.data.profiles[0];
        for (const key of ["id", "email", "phone", "isEmailVerified", "isPhoneVerified", "lastLoginAt", "preferences", "fullName"]) {
            (0, vitest_1.expect)(card).not.toHaveProperty(key);
        }
    });
});
(0, vitest_1.describe)("GET /api/v1/discovery — mandatory filters and hard constraints", () => {
    (0, vitest_1.it)("applies the budget filter (no overlap → excluded)", async () => {
        const me = await (0, helpers_js_1.onboardedUser)({ profile: { budgetMin: 15000, budgetMax: 20000 } });
        const overlap = await (0, helpers_js_1.onboardedUser)({ profile: { budgetMin: 19000, budgetMax: 26000 } });
        await (0, helpers_js_1.onboardedUser)({ profile: { budgetMin: 21000, budgetMax: 26000 } });
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(me))).toEqual([overlap.publicId]);
    });
    (0, vitest_1.it)("requires at least one shared locality", async () => {
        const me = await (0, helpers_js_1.onboardedUser)({ profile: { preferredLocalities: ["powai"] } });
        const shared = await (0, helpers_js_1.onboardedUser)({ profile: { preferredLocalities: ["powai", "thane"] } });
        await (0, helpers_js_1.onboardedUser)({ profile: { preferredLocalities: ["bandra"] } });
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(me))).toEqual([shared.publicId]);
    });
    (0, vitest_1.it)("returns nobody for another city and rejects unsupported cities", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        await (0, helpers_js_1.onboardedUser)();
        const mumbai = await (0, helpers_js_1.discover)(me, "?city=Mumbai");
        (0, vitest_1.expect)(mumbai.body.data.pagination.total).toBe(1);
        const bad = await (0, helpers_js_1.discover)(me, "?city=Atlantis");
        (0, vitest_1.expect)(bad.status).toBe(422);
        (0, vitest_1.expect)(bad.body.errors[0].field).toBe("query.city");
    });
    (0, vitest_1.it)("enforces a non-negotiable in both directions", async () => {
        const nonSmokerStrict = await (0, helpers_js_1.onboardedUser)({
            preferences: [{ preferenceKey: "smoking_habit", preferenceValue: "never", importanceLevel: "very_important", isNonNegotiable: true }],
        });
        const smoker = await (0, helpers_js_1.onboardedUser)({ lifestyle: { smokingHabit: "regularly" } });
        const nonSmoker = await (0, helpers_js_1.onboardedUser)();
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(nonSmokerStrict))).toEqual([nonSmoker.publicId]);
        // The smoker doesn't see the user who ruled them out either.
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(smoker))).toEqual([nonSmoker.publicId]);
    });
    (0, vitest_1.it)("the same preference marked flexible only lowers the score", async () => {
        const me = await (0, helpers_js_1.onboardedUser)({
            preferences: [{ preferenceKey: "smoking_habit", preferenceValue: "never", importanceLevel: "flexible", isNonNegotiable: false }],
        });
        const smoker = await (0, helpers_js_1.onboardedUser)({ lifestyle: { smokingHabit: "regularly" } });
        const res = await (0, helpers_js_1.discover)(me);
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(res)).toEqual([smoker.publicId]);
        (0, vitest_1.expect)(res.body.data.profiles[0].compatibility.compatibilityScore).toBeLessThan(100);
    });
    (0, vitest_1.it)("excludes incomplete, suspended and deleted users", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const suspended = await (0, helpers_js_1.onboardedUser)();
        const deleted = await (0, helpers_js_1.onboardedUser)();
        await (0, helpers_js_1.registerUser)(); // incomplete
        await index_js_1.User.update({ accountStatus: "suspended" }, { where: { id: suspended.id } });
        await index_js_1.User.destroy({ where: { id: deleted.id } }); // paranoid soft delete
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(me))).toEqual([]);
    });
    (0, vitest_1.it)("excludes users blocked in either direction", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const blockedByMe = await (0, helpers_js_1.onboardedUser)();
        const blockedMe = await (0, helpers_js_1.onboardedUser)();
        const visible = await (0, helpers_js_1.onboardedUser)();
        await index_js_1.UserBlock.create({ blockerUserId: me.id, blockedUserId: blockedByMe.id });
        await index_js_1.UserBlock.create({ blockerUserId: blockedMe.id, blockedUserId: me.id });
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(me))).toEqual([visible.publicId]);
    });
    (0, vitest_1.it)("excludes users already liked or passed", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const liked = await (0, helpers_js_1.onboardedUser)();
        const passed = await (0, helpers_js_1.onboardedUser)();
        const fresh = await (0, helpers_js_1.onboardedUser)();
        (0, vitest_1.expect)((await (0, helpers_js_1.act)(me, liked, "LIKE")).status).toBe(200);
        (0, vitest_1.expect)((await (0, helpers_js_1.act)(me, passed, "PASS")).status).toBe(200);
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(me))).toEqual([fresh.publicId]);
        // Their decision about me doesn't hide them from me.
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(liked))).toContain(me.publicId);
    });
});
(0, vitest_1.describe)("GET /api/v1/discovery — query filters, sorting, pagination", () => {
    (0, vitest_1.it)("filters by lifestyle values and compatibility range", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const remote = await (0, helpers_js_1.onboardedUser)({ lifestyle: { workMode: "remote" } });
        const lateOwl = await (0, helpers_js_1.onboardedUser)({ lifestyle: { sleepTime: "01:30", smokingHabit: "outside_only" } });
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(me, "?workMode=remote"))).toEqual([remote.publicId]);
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(me, "?sleepTime=late"))).toEqual([lateOwl.publicId]);
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(me, "?smokingHabit=never,outside_only")).sort()).toEqual([remote.publicId, lateOwl.publicId].sort());
        const high = await (0, helpers_js_1.discover)(me, "?minCompatibility=95");
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(high)).toEqual([remote.publicId]);
        const low = await (0, helpers_js_1.discover)(me, "?maxCompatibility=94");
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(low)).toEqual([lateOwl.publicId]);
    });
    (0, vitest_1.it)("filters by budget range and locality", async () => {
        const me = await (0, helpers_js_1.onboardedUser)({ profile: { budgetMin: 10000, budgetMax: 30000, preferredLocalities: ["powai", "thane"] } });
        const cheap = await (0, helpers_js_1.onboardedUser)({ profile: { budgetMin: 10000, budgetMax: 12000, preferredLocalities: ["thane"] } });
        const pricey = await (0, helpers_js_1.onboardedUser)({ profile: { budgetMin: 25000, budgetMax: 30000, preferredLocalities: ["powai"] } });
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(me, "?maxBudget=15000"))).toEqual([cheap.publicId]);
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(me, "?minBudget=20000"))).toEqual([pricey.publicId]);
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(me, "?locality=powai"))).toEqual([pricey.publicId]);
    });
    (0, vitest_1.it)("sorts by compatibility (highest first)", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const close = await (0, helpers_js_1.onboardedUser)({ lifestyle: { sleepTime: "23:30" } });
        const far = await (0, helpers_js_1.onboardedUser)({ lifestyle: { sleepTime: "02:00", cleaningFrequency: "rarely" } });
        const twin = await (0, helpers_js_1.onboardedUser)();
        const res = await (0, helpers_js_1.discover)(me);
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(res)).toEqual([twin.publicId, close.publicId, far.publicId]);
        const scores = res.body.data.profiles.map((p) => p.compatibility.compatibilityScore);
        (0, vitest_1.expect)([...scores].sort((a, b) => b - a)).toEqual(scores);
    });
    (0, vitest_1.it)("paginates without duplicates across pages", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const others = [];
        for (let i = 0; i < 5; i += 1)
            others.push(await (0, helpers_js_1.onboardedUser)());
        const p1 = await (0, helpers_js_1.discover)(me, "?limit=2&page=1");
        const p2 = await (0, helpers_js_1.discover)(me, "?limit=2&page=2");
        const p3 = await (0, helpers_js_1.discover)(me, "?limit=2&page=3");
        (0, vitest_1.expect)(p1.body.data.pagination).toEqual({ page: 1, limit: 2, total: 5, totalPages: 3 });
        const seen = [...(0, helpers_js_1.discoveredIds)(p1), ...(0, helpers_js_1.discoveredIds)(p2), ...(0, helpers_js_1.discoveredIds)(p3)];
        (0, vitest_1.expect)(seen).toHaveLength(5);
        (0, vitest_1.expect)(new Set(seen).size).toBe(5);
        (0, vitest_1.expect)(seen.sort()).toEqual(others.map((o) => o.publicId).sort());
    });
    (0, vitest_1.it)("validates query parameters", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        for (const q of ["?limit=500", "?page=0", "?minBudget=5000&maxBudget=1000", "?smokingHabit=sometimes", "?sortBy=random"]) {
            const res = await (0, helpers_js_1.discover)(me, q);
            (0, vitest_1.expect)(res.status, q).toBe(422);
        }
    });
});
(0, vitest_1.describe)("GET /api/v1/discovery/profiles/:userId", () => {
    (0, vitest_1.it)("returns one profile with compatibility and records the view once per pair", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const other = await (0, helpers_js_1.onboardedUser)();
        for (let i = 0; i < 3; i += 1) {
            const res = await (0, helpers_js_1.api)().get(`/api/v1/discovery/profiles/${other.publicId}`).set((0, helpers_js_1.bearer)(me.token));
            (0, vitest_1.expect)(res.status).toBe(200);
            (0, vitest_1.expect)(res.body.data.profile.userId).toBe(other.publicId);
            (0, vitest_1.expect)(res.body.data).toMatchObject({ myAction: null, isSaved: false, matchId: null });
        }
        const stats = await (0, helpers_js_1.api)().get("/api/v1/discovery/stats").set((0, helpers_js_1.bearer)(me.token));
        (0, vitest_1.expect)(stats.body.data.totalProfilesViewed).toBe(1);
    });
    (0, vitest_1.it)("gives the same 404 for unknown, blocked, incompatible and incomplete users", async () => {
        const me = await (0, helpers_js_1.onboardedUser)({
            preferences: [{ preferenceKey: "smoking_habit", preferenceValue: "never", importanceLevel: "important", isNonNegotiable: true }],
        });
        const smoker = await (0, helpers_js_1.onboardedUser)({ lifestyle: { smokingHabit: "regularly" } });
        const blocked = await (0, helpers_js_1.onboardedUser)();
        const incomplete = await (0, helpers_js_1.registerUser)();
        await index_js_1.UserBlock.create({ blockerUserId: blocked.id, blockedUserId: me.id });
        const ids = [smoker.publicId, blocked.publicId, incomplete.user.id, "6f1c1f1e-0000-4000-8000-000000000000"];
        const bodies = [];
        for (const id of ids) {
            const res = await (0, helpers_js_1.api)().get(`/api/v1/discovery/profiles/${id}`).set((0, helpers_js_1.bearer)(me.token));
            (0, vitest_1.expect)(res.status, id).toBe(404);
            bodies.push(res.body.message);
        }
        (0, vitest_1.expect)(new Set(bodies).size).toBe(1);
    });
    (0, vitest_1.it)("rejects non-UUID ids", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const res = await (0, helpers_js_1.api)().get("/api/v1/discovery/profiles/25").set((0, helpers_js_1.bearer)(me.token));
        (0, vitest_1.expect)(res.status).toBe(422);
    });
});
