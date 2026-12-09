"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const index_js_1 = require("../src/models/index.js");
const helpers_js_1 = require("./helpers.js");
const likeRows = (from, to) => index_js_1.UserLike.findAll({ where: { fromUserId: from.id, toUserId: to.id } });
(0, vitest_1.describe)("POST /api/v1/discovery/action", () => {
    (0, vitest_1.it)("records a LIKE and a PASS", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const a = await (0, helpers_js_1.onboardedUser)();
        const b = await (0, helpers_js_1.onboardedUser)();
        const like = await (0, helpers_js_1.act)(me, a, "LIKE");
        (0, vitest_1.expect)(like.status).toBe(200);
        (0, vitest_1.expect)(like.body).toMatchObject({ message: "Profile liked", data: { action: "LIKE", isMatch: false, match: null } });
        const pass = await (0, helpers_js_1.act)(me, b, "pass"); // case-insensitive
        (0, vitest_1.expect)(pass.body).toMatchObject({ message: "Profile passed", data: { action: "PASS", isMatch: false } });
        (0, vitest_1.expect)((await likeRows(me, a))[0].action).toBe("like");
        (0, vitest_1.expect)((await likeRows(me, b))[0].action).toBe("pass");
    });
    (0, vitest_1.it)("requires authentication and validates the body", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const other = await (0, helpers_js_1.onboardedUser)();
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().post("/api/v1/discovery/action").send({ targetUserId: other.publicId, action: "LIKE" })).status).toBe(401);
        for (const body of [
            { targetUserId: other.publicId, action: "SUPERLIKE" },
            { targetUserId: 25, action: "LIKE" },
            { action: "LIKE" },
            // A client-supplied score is rejected, never trusted.
            { targetUserId: other.publicId, action: "LIKE", compatibilityScore: 100 },
        ]) {
            const res = await (0, helpers_js_1.api)().post("/api/v1/discovery/action").set((0, helpers_js_1.bearer)(me.token)).send(body);
            (0, vitest_1.expect)(res.status, JSON.stringify(body)).toBe(422);
        }
    });
    (0, vitest_1.it)("prevents acting on yourself", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const res = await (0, helpers_js_1.act)(me, me, "LIKE");
        (0, vitest_1.expect)(res.status).toBe(422);
        (0, vitest_1.expect)(res.body.errors[0].field).toBe("userId");
    });
    (0, vitest_1.it)("returns 404 for unavailable targets (hard-constraint fail, blocked, unknown)", async () => {
        const me = await (0, helpers_js_1.onboardedUser)({ profile: { budgetMin: 10000, budgetMax: 12000 } });
        const tooExpensive = await (0, helpers_js_1.onboardedUser)({ profile: { budgetMin: 25000, budgetMax: 30000 } });
        (0, vitest_1.expect)((await (0, helpers_js_1.act)(me, tooExpensive, "LIKE")).status).toBe(404);
        (0, vitest_1.expect)((await (0, helpers_js_1.act)(me, "6f1c1f1e-0000-4000-8000-000000000000", "LIKE")).status).toBe(404);
        (0, vitest_1.expect)(await index_js_1.UserLike.count()).toBe(0);
    });
    (0, vitest_1.it)("is rate limited per user", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const other = await (0, helpers_js_1.onboardedUser)();
        const res = await (0, helpers_js_1.act)(me, other, "LIKE");
        // draft-8 headers from the per-user discovery action limiter.
        (0, vitest_1.expect)(res.headers["ratelimit-policy"]).toMatch(/^"300-in-15min"; q=300; w=900/);
        (0, vitest_1.expect)(res.headers["ratelimit"]).toMatch(/r=\d+/);
    });
    (0, vitest_1.it)("duplicate likes are idempotent (one row)", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const other = await (0, helpers_js_1.onboardedUser)();
        for (let i = 0; i < 3; i += 1)
            (0, vitest_1.expect)((await (0, helpers_js_1.act)(me, other, "LIKE")).status).toBe(200);
        (0, vitest_1.expect)(await likeRows(me, other)).toHaveLength(1);
    });
    (0, vitest_1.it)("concurrent duplicate likes still create one row", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const other = await (0, helpers_js_1.onboardedUser)();
        const results = await Promise.all(Array.from({ length: 5 }, () => (0, helpers_js_1.act)(me, other, "LIKE")));
        (0, vitest_1.expect)(results.map((r) => r.status)).toEqual([200, 200, 200, 200, 200]);
        (0, vitest_1.expect)(await likeRows(me, other)).toHaveLength(1);
    });
    (0, vitest_1.it)("allows changing PASS to LIKE (and LIKE back to PASS before a match)", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const other = await (0, helpers_js_1.onboardedUser)();
        await (0, helpers_js_1.act)(me, other, "PASS");
        await (0, helpers_js_1.act)(me, other, "LIKE");
        (0, vitest_1.expect)((await likeRows(me, other)).map((r) => r.action)).toEqual(["like"]);
        await (0, helpers_js_1.act)(me, other, "PASS");
        (0, vitest_1.expect)((await likeRows(me, other)).map((r) => r.action)).toEqual(["pass"]);
    });
    (0, vitest_1.it)("does not match when one side passed", async () => {
        const a = await (0, helpers_js_1.onboardedUser)();
        const b = await (0, helpers_js_1.onboardedUser)();
        await (0, helpers_js_1.act)(a, b, "LIKE");
        const res = await (0, helpers_js_1.act)(b, a, "PASS");
        (0, vitest_1.expect)(res.body.data.isMatch).toBe(false);
        (0, vitest_1.expect)(await index_js_1.Match.count()).toBe(0);
    });
});
(0, vitest_1.describe)("mutual matching", () => {
    (0, vitest_1.it)("creates a match when both like each other, with a server-computed snapshot score", async () => {
        const a = await (0, helpers_js_1.onboardedUser)();
        const b = await (0, helpers_js_1.onboardedUser)({ lifestyle: { sleepTime: "00:00" } });
        (0, vitest_1.expect)((await (0, helpers_js_1.act)(a, b, "LIKE")).body.data.isMatch).toBe(false);
        const res = await (0, helpers_js_1.act)(b, a, "LIKE");
        (0, vitest_1.expect)(res.status).toBe(200);
        (0, vitest_1.expect)(res.body.message).toBe("It's a match!");
        (0, vitest_1.expect)(res.body.data.isMatch).toBe(true);
        const match = await index_js_1.Match.findOne();
        (0, vitest_1.expect)(match).not.toBeNull();
        (0, vitest_1.expect)(Number(match.userOneId)).toBe(Math.min(a.id, b.id));
        (0, vitest_1.expect)(Number(match.userTwoId)).toBe(Math.max(a.id, b.id));
        (0, vitest_1.expect)(match.status).toBe("active");
        (0, vitest_1.expect)(match.compatibilityScoreAtMatch).toBe(res.body.data.match.compatibilityScore);
        (0, vitest_1.expect)(res.body.data.match.compatibilityScore).toBeLessThan(100);
        (0, vitest_1.expect)(res.body.data.match.matchId).toBe(match.publicId);
    });
    (0, vitest_1.it)("rejects further actions on a matched pair and never duplicates the match", async () => {
        const a = await (0, helpers_js_1.onboardedUser)();
        const b = await (0, helpers_js_1.onboardedUser)();
        await (0, helpers_js_1.act)(a, b, "LIKE");
        await (0, helpers_js_1.act)(b, a, "LIKE");
        const again = await (0, helpers_js_1.act)(a, b, "LIKE");
        (0, vitest_1.expect)(again.status).toBe(409);
        (0, vitest_1.expect)(again.body.code).toBe("ALREADY_MATCHED");
        (0, vitest_1.expect)((await (0, helpers_js_1.act)(b, a, "PASS")).status).toBe(409);
        (0, vitest_1.expect)(await index_js_1.Match.count()).toBe(1);
    });
    (0, vitest_1.it)("concurrent mutual likes create exactly one match (repeated)", async () => {
        for (let round = 0; round < 5; round += 1) {
            const a = await (0, helpers_js_1.onboardedUser)();
            const b = await (0, helpers_js_1.onboardedUser)();
            const [ra, rb] = await Promise.all([(0, helpers_js_1.act)(a, b, "LIKE"), (0, helpers_js_1.act)(b, a, "LIKE")]);
            (0, vitest_1.expect)([ra.status, rb.status]).toEqual([200, 200]);
            // Exactly one of the two requests reports the match.
            (0, vitest_1.expect)([ra.body.data.isMatch, rb.body.data.isMatch].filter(Boolean)).toHaveLength(1);
            const [one, two] = a.id < b.id ? [a.id, b.id] : [b.id, a.id];
            (0, vitest_1.expect)(await index_js_1.Match.count({ where: { userOneId: one, userTwoId: two } })).toBe(1);
        }
    });
    (0, vitest_1.it)("matched users disappear from each other's discovery", async () => {
        const a = await (0, helpers_js_1.onboardedUser)();
        const b = await (0, helpers_js_1.onboardedUser)();
        await (0, helpers_js_1.act)(a, b, "LIKE");
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(b))).toEqual([a.publicId]);
        await (0, helpers_js_1.act)(b, a, "LIKE");
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(a))).toEqual([]);
        (0, vitest_1.expect)((0, helpers_js_1.discoveredIds)(await (0, helpers_js_1.discover)(b))).toEqual([]);
    });
});
async function matchedPair() {
    const a = await (0, helpers_js_1.onboardedUser)({ profile: { companyName: "Shared Corp" } });
    const b = await (0, helpers_js_1.onboardedUser)({ fullName: "Meera Nair" });
    await (0, helpers_js_1.act)(a, b, "LIKE");
    const res = await (0, helpers_js_1.act)(b, a, "LIKE");
    return { a, b, matchId: res.body.data.match.matchId };
}
(0, vitest_1.describe)("matches API", () => {
    (0, vitest_1.it)("lists matches with the other user's safe profile", async () => {
        const { a, b, matchId } = await matchedPair();
        const res = await (0, helpers_js_1.api)().get("/api/v1/matches").set((0, helpers_js_1.bearer)(a.token));
        (0, vitest_1.expect)(res.status).toBe(200);
        (0, vitest_1.expect)(res.body.data.pagination).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });
        const [m] = res.body.data.matches;
        (0, vitest_1.expect)(m).toMatchObject({ matchId, status: "active", endedAt: null, endedByMe: null });
        (0, vitest_1.expect)(m.user).toMatchObject({ userId: b.publicId, displayName: "Meera N." });
        (0, vitest_1.expect)(m.user).toHaveProperty("companyName"); // revealed after matching
        (0, vitest_1.expect)(typeof m.compatibilityScoreAtMatch).toBe("number");
        (0, helpers_js_1.expectNoSecrets)(res.body);
        (0, vitest_1.expect)(JSON.stringify(res.body)).not.toContain(b.email);
        const other = await (0, helpers_js_1.api)().get("/api/v1/matches").set((0, helpers_js_1.bearer)(b.token));
        (0, vitest_1.expect)(other.body.data.matches[0].user.companyName).toBe("Shared Corp");
    });
    (0, vitest_1.it)("returns match detail with snapshot and live breakdown", async () => {
        const { a, matchId } = await matchedPair();
        const res = await (0, helpers_js_1.api)().get(`/api/v1/matches/${matchId}`).set((0, helpers_js_1.bearer)(a.token));
        (0, vitest_1.expect)(res.status).toBe(200);
        (0, vitest_1.expect)(res.body.data.match.compatibility).toMatchObject({
            compatibilityScore: vitest_1.expect.any(Number),
            breakdown: vitest_1.expect.any(Object),
            strengths: vitest_1.expect.any(Array),
            potentialConflicts: vitest_1.expect.any(Array),
            explanation: vitest_1.expect.any(String),
        });
    });
    (0, vitest_1.it)("hides other people's matches (no IDOR)", async () => {
        const { matchId } = await matchedPair();
        const outsider = await (0, helpers_js_1.onboardedUser)();
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().get(`/api/v1/matches/${matchId}`).set((0, helpers_js_1.bearer)(outsider.token))).status).toBe(404);
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().delete(`/api/v1/matches/${matchId}`).set((0, helpers_js_1.bearer)(outsider.token))).status).toBe(404);
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().get("/api/v1/matches/1").set((0, helpers_js_1.bearer)(outsider.token))).status).toBe(422); // numeric ids rejected
        (0, vitest_1.expect)((await index_js_1.Match.findOne({ where: { publicId: matchId } })).status).toBe("active");
    });
    (0, vitest_1.it)("unmatching keeps the row, records who ended it and is idempotent", async () => {
        const { a, b, matchId } = await matchedPair();
        const res = await (0, helpers_js_1.api)().delete(`/api/v1/matches/${matchId}`).set((0, helpers_js_1.bearer)(a.token));
        (0, vitest_1.expect)(res.status).toBe(200);
        (0, vitest_1.expect)(res.body.data.match).toMatchObject({ status: "unmatched", endedByMe: true });
        const again = await (0, helpers_js_1.api)().delete(`/api/v1/matches/${matchId}`).set((0, helpers_js_1.bearer)(b.token));
        (0, vitest_1.expect)(again.body.data.match).toMatchObject({ status: "unmatched", endedByMe: false });
        const row = await index_js_1.Match.findOne({ where: { publicId: matchId } });
        (0, vitest_1.expect)(row.status).toBe("unmatched");
        (0, vitest_1.expect)(Number(row.endedByUserId)).toBe(a.id);
        // Active list hides it; status=all shows it.
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().get("/api/v1/matches").set((0, helpers_js_1.bearer)(b.token))).body.data.matches).toHaveLength(0);
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().get("/api/v1/matches?status=all").set((0, helpers_js_1.bearer)(b.token))).body.data.matches).toHaveLength(1);
        // The pair can't rematch.
        (0, vitest_1.expect)((await (0, helpers_js_1.act)(a, b, "LIKE")).body.code).toBe("ALREADY_MATCHED");
    });
});
(0, vitest_1.describe)("saved profiles", () => {
    (0, vitest_1.it)("saves, prevents duplicates, lists and removes", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const other = await (0, helpers_js_1.onboardedUser)();
        const url = `/api/v1/saved-profiles/${other.publicId}`;
        const first = await (0, helpers_js_1.api)().post(url).set((0, helpers_js_1.bearer)(me.token));
        (0, vitest_1.expect)(first.status).toBe(201);
        (0, vitest_1.expect)(first.body.data.user.userId).toBe(other.publicId);
        const second = await (0, helpers_js_1.api)().post(url).set((0, helpers_js_1.bearer)(me.token));
        (0, vitest_1.expect)(second.status).toBe(200);
        (0, vitest_1.expect)(await index_js_1.SavedProfile.count()).toBe(1);
        const list = await (0, helpers_js_1.api)().get("/api/v1/saved-profiles").set((0, helpers_js_1.bearer)(me.token));
        (0, vitest_1.expect)(list.status).toBe(200);
        (0, vitest_1.expect)(list.body.data.profiles.map((p) => p.user.userId)).toEqual([other.publicId]);
        (0, vitest_1.expect)(list.body.data.profiles[0].user.compatibility.compatibilityScore).toBe(100);
        (0, helpers_js_1.expectNoSecrets)(list.body);
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().delete(url).set((0, helpers_js_1.bearer)(me.token))).status).toBe(200);
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().delete(url).set((0, helpers_js_1.bearer)(me.token))).status).toBe(404);
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().get("/api/v1/saved-profiles").set((0, helpers_js_1.bearer)(me.token))).body.data.profiles).toEqual([]);
    });
    (0, vitest_1.it)("can't save yourself or an unavailable profile", async () => {
        const me = await (0, helpers_js_1.onboardedUser)({ profile: { budgetMin: 10000, budgetMax: 12000 } });
        const incompatible = await (0, helpers_js_1.onboardedUser)({ profile: { budgetMin: 25000, budgetMax: 30000 } });
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().post(`/api/v1/saved-profiles/${me.publicId}`).set((0, helpers_js_1.bearer)(me.token))).status).toBe(422);
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().post(`/api/v1/saved-profiles/${incompatible.publicId}`).set((0, helpers_js_1.bearer)(me.token))).status).toBe(404);
    });
    (0, vitest_1.it)("hides saved profiles once either user blocks the other", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const other = await (0, helpers_js_1.onboardedUser)();
        await (0, helpers_js_1.api)().post(`/api/v1/saved-profiles/${other.publicId}`).set((0, helpers_js_1.bearer)(me.token));
        // A block row created outside the API (e.g. by moderation) is still respected by the list.
        await index_js_1.UserBlock.create({ blockerUserId: other.id, blockedUserId: me.id });
        const list = await (0, helpers_js_1.api)().get("/api/v1/saved-profiles").set((0, helpers_js_1.bearer)(me.token));
        (0, vitest_1.expect)(list.body.data.profiles).toEqual([]);
        (0, vitest_1.expect)(list.body.data.pagination.total).toBe(0);
    });
});
(0, vitest_1.describe)("blocks API", () => {
    (0, vitest_1.it)("blocking ends the match, removes saved profiles and hides both users", async () => {
        const { a, b, matchId } = await matchedPair();
        await index_js_1.SavedProfile.bulkCreate([
            { userId: a.id, savedUserId: b.id },
            { userId: b.id, savedUserId: a.id },
        ]);
        const res = await (0, helpers_js_1.api)().post(`/api/v1/blocks/${b.publicId}`).set((0, helpers_js_1.bearer)(a.token));
        (0, vitest_1.expect)(res.status).toBe(201);
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().post(`/api/v1/blocks/${b.publicId}`).set((0, helpers_js_1.bearer)(a.token))).status).toBe(200);
        (0, vitest_1.expect)((await index_js_1.Match.findOne({ where: { publicId: matchId } })).status).toBe("blocked");
        (0, vitest_1.expect)(await index_js_1.SavedProfile.count()).toBe(0);
        // Neither side can see the match anymore.
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().get(`/api/v1/matches/${matchId}`).set((0, helpers_js_1.bearer)(b.token))).status).toBe(404);
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().get("/api/v1/matches?status=all").set((0, helpers_js_1.bearer)(b.token))).body.data.matches).toEqual([]);
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().get(`/api/v1/discovery/profiles/${a.publicId}`).set((0, helpers_js_1.bearer)(b.token))).status).toBe(404);
        const list = await (0, helpers_js_1.api)().get("/api/v1/blocks").set((0, helpers_js_1.bearer)(a.token));
        (0, vitest_1.expect)(list.body.data.blocks).toEqual([{ userId: b.publicId, displayName: "Meera N.", blockedAt: vitest_1.expect.any(String) }]);
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().delete(`/api/v1/blocks/${b.publicId}`).set((0, helpers_js_1.bearer)(a.token))).status).toBe(200);
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().delete(`/api/v1/blocks/${b.publicId}`).set((0, helpers_js_1.bearer)(a.token))).status).toBe(404);
        // Unblocking doesn't revive the match.
        (0, vitest_1.expect)((await index_js_1.Match.findOne({ where: { publicId: matchId } })).status).toBe("blocked");
    });
    (0, vitest_1.it)("blocked users can't like each other", async () => {
        const a = await (0, helpers_js_1.onboardedUser)();
        const b = await (0, helpers_js_1.onboardedUser)();
        await (0, helpers_js_1.api)().post(`/api/v1/blocks/${a.publicId}`).set((0, helpers_js_1.bearer)(b.token));
        (0, vitest_1.expect)((await (0, helpers_js_1.act)(a, b, "LIKE")).status).toBe(404);
    });
    (0, vitest_1.it)("can't block yourself", async () => {
        const a = await (0, helpers_js_1.onboardedUser)();
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().post(`/api/v1/blocks/${a.publicId}`).set((0, helpers_js_1.bearer)(a.token))).status).toBe(422);
    });
});
(0, vitest_1.describe)("GET /api/v1/discovery/stats", () => {
    (0, vitest_1.it)("counts likes received, matches, profiles viewed and saved — for the requester only", async () => {
        const me = await (0, helpers_js_1.onboardedUser)();
        const fan1 = await (0, helpers_js_1.onboardedUser)();
        const fan2 = await (0, helpers_js_1.onboardedUser)();
        const blockedFan = await (0, helpers_js_1.onboardedUser)();
        await (0, helpers_js_1.act)(fan1, me, "LIKE");
        await (0, helpers_js_1.act)(fan2, me, "LIKE");
        await (0, helpers_js_1.act)(blockedFan, me, "LIKE");
        await (0, helpers_js_1.act)(me, fan1, "LIKE"); // match with fan1
        await (0, helpers_js_1.api)().post(`/api/v1/blocks/${blockedFan.publicId}`).set((0, helpers_js_1.bearer)(me.token));
        await (0, helpers_js_1.api)().post(`/api/v1/saved-profiles/${fan2.publicId}`).set((0, helpers_js_1.bearer)(me.token));
        await (0, helpers_js_1.api)().get(`/api/v1/discovery/profiles/${fan2.publicId}`).set((0, helpers_js_1.bearer)(me.token));
        const res = await (0, helpers_js_1.api)().get("/api/v1/discovery/stats").set((0, helpers_js_1.bearer)(me.token));
        (0, vitest_1.expect)(res.status).toBe(200);
        (0, vitest_1.expect)(res.body.data).toEqual({
            totalLikesReceived: 2,
            totalMatches: 1,
            totalProfilesViewed: 1,
            totalSavedProfiles: 1,
        });
        // fan2's stats show their own activity, not mine.
        const theirs = await (0, helpers_js_1.api)().get("/api/v1/discovery/stats").set((0, helpers_js_1.bearer)(fan2.token));
        (0, vitest_1.expect)(theirs.body.data).toEqual({ totalLikesReceived: 0, totalMatches: 0, totalProfilesViewed: 0, totalSavedProfiles: 0 });
    });
});
