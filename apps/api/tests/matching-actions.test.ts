import { describe, expect, it } from "vitest";

import { Match, SavedProfile, UserBlock, UserLike } from "../src/models/index.js";
import { act, api, bearer, discover, discoveredIds, expectNoSecrets, onboardedUser, type OnboardedUser } from "./helpers.js";

const likeRows = (from: OnboardedUser, to: OnboardedUser) =>
  UserLike.findAll({ where: { fromUserId: from.id, toUserId: to.id } });

describe("POST /api/v1/discovery/action", () => {
  it("records a LIKE and a PASS", async () => {
    const me = await onboardedUser();
    const a = await onboardedUser();
    const b = await onboardedUser();

    const like = await act(me, a, "LIKE");
    expect(like.status).toBe(200);
    expect(like.body).toMatchObject({ message: "Profile liked", data: { action: "LIKE", isMatch: false, match: null } });
    const pass = await act(me, b, "pass" as "PASS"); // case-insensitive
    expect(pass.body).toMatchObject({ message: "Profile passed", data: { action: "PASS", isMatch: false } });
    expect((await likeRows(me, a))[0]!.action).toBe("like");
    expect((await likeRows(me, b))[0]!.action).toBe("pass");
  });

  it("requires authentication and validates the body", async () => {
    const me = await onboardedUser();
    const other = await onboardedUser();
    expect((await api().post("/api/v1/discovery/action").send({ targetUserId: other.publicId, action: "LIKE" })).status).toBe(401);
    for (const body of [
      { targetUserId: other.publicId, action: "SUPERLIKE" },
      { targetUserId: 25, action: "LIKE" },
      { action: "LIKE" },
      // A client-supplied score is rejected, never trusted.
      { targetUserId: other.publicId, action: "LIKE", compatibilityScore: 100 },
    ]) {
      const res = await api().post("/api/v1/discovery/action").set(bearer(me.token)).send(body);
      expect(res.status, JSON.stringify(body)).toBe(422);
    }
  });

  it("prevents acting on yourself", async () => {
    const me = await onboardedUser();
    const res = await act(me, me, "LIKE");
    expect(res.status).toBe(422);
    expect(res.body.errors[0].field).toBe("userId");
  });

  it("returns 404 for unavailable targets (hard-constraint fail, blocked, unknown)", async () => {
    const me = await onboardedUser({ profile: { budgetMin: 10000, budgetMax: 12000 } });
    const tooExpensive = await onboardedUser({ profile: { budgetMin: 25000, budgetMax: 30000 } });
    expect((await act(me, tooExpensive, "LIKE")).status).toBe(404);
    expect((await act(me, "6f1c1f1e-0000-4000-8000-000000000000", "LIKE")).status).toBe(404);
    expect(await UserLike.count()).toBe(0);
  });

  it("is rate limited per user", async () => {
    const me = await onboardedUser();
    const other = await onboardedUser();
    const res = await act(me, other, "LIKE");
    // draft-8 headers from the per-user discovery action limiter.
    expect(res.headers["ratelimit-policy"]).toMatch(/^"300-in-15min"; q=300; w=900/);
    expect(res.headers["ratelimit"]).toMatch(/r=\d+/);
  });

  it("duplicate likes are idempotent (one row)", async () => {
    const me = await onboardedUser();
    const other = await onboardedUser();
    for (let i = 0; i < 3; i += 1) expect((await act(me, other, "LIKE")).status).toBe(200);
    expect(await likeRows(me, other)).toHaveLength(1);
  });

  it("concurrent duplicate likes still create one row", async () => {
    const me = await onboardedUser();
    const other = await onboardedUser();
    const results = await Promise.all(Array.from({ length: 5 }, () => act(me, other, "LIKE")));
    expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200, 200]);
    expect(await likeRows(me, other)).toHaveLength(1);
  });

  it("allows changing PASS to LIKE (and LIKE back to PASS before a match)", async () => {
    const me = await onboardedUser();
    const other = await onboardedUser();
    await act(me, other, "PASS");
    await act(me, other, "LIKE");
    expect((await likeRows(me, other)).map((r) => r.action)).toEqual(["like"]);
    await act(me, other, "PASS");
    expect((await likeRows(me, other)).map((r) => r.action)).toEqual(["pass"]);
  });

  it("does not match when one side passed", async () => {
    const a = await onboardedUser();
    const b = await onboardedUser();
    await act(a, b, "LIKE");
    const res = await act(b, a, "PASS");
    expect(res.body.data.isMatch).toBe(false);
    expect(await Match.count()).toBe(0);
  });
});

describe("mutual matching", () => {
  it("creates a match when both like each other, with a server-computed snapshot score", async () => {
    const a = await onboardedUser();
    const b = await onboardedUser({ lifestyle: { sleepTime: "00:00" } });
    expect((await act(a, b, "LIKE")).body.data.isMatch).toBe(false);
    const res = await act(b, a, "LIKE");
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("It's a match!");
    expect(res.body.data.isMatch).toBe(true);

    const match = await Match.findOne();
    expect(match).not.toBeNull();
    expect(Number(match!.userOneId)).toBe(Math.min(a.id, b.id));
    expect(Number(match!.userTwoId)).toBe(Math.max(a.id, b.id));
    expect(match!.status).toBe("active");
    expect(match!.compatibilityScoreAtMatch).toBe(res.body.data.match.compatibilityScore);
    expect(res.body.data.match.compatibilityScore).toBeLessThan(100);
    expect(res.body.data.match.matchId).toBe(match!.publicId);
  });

  it("rejects further actions on a matched pair and never duplicates the match", async () => {
    const a = await onboardedUser();
    const b = await onboardedUser();
    await act(a, b, "LIKE");
    await act(b, a, "LIKE");
    const again = await act(a, b, "LIKE");
    expect(again.status).toBe(409);
    expect(again.body.code).toBe("ALREADY_MATCHED");
    expect((await act(b, a, "PASS")).status).toBe(409);
    expect(await Match.count()).toBe(1);
  });

  it("concurrent mutual likes create exactly one match (repeated)", async () => {
    for (let round = 0; round < 5; round += 1) {
      const a = await onboardedUser();
      const b = await onboardedUser();
      const [ra, rb] = await Promise.all([act(a, b, "LIKE"), act(b, a, "LIKE")]);
      expect([ra.status, rb.status]).toEqual([200, 200]);
      // Exactly one of the two requests reports the match.
      expect([ra.body.data.isMatch, rb.body.data.isMatch].filter(Boolean)).toHaveLength(1);
      const [one, two] = a.id < b.id ? [a.id, b.id] : [b.id, a.id];
      expect(await Match.count({ where: { userOneId: one, userTwoId: two } })).toBe(1);
    }
  });

  it("matched users disappear from each other's discovery", async () => {
    const a = await onboardedUser();
    const b = await onboardedUser();
    await act(a, b, "LIKE");
    expect(discoveredIds(await discover(b))).toEqual([a.publicId]);
    await act(b, a, "LIKE");
    expect(discoveredIds(await discover(a))).toEqual([]);
    expect(discoveredIds(await discover(b))).toEqual([]);
  });
});

async function matchedPair() {
  const a = await onboardedUser({ profile: { companyName: "Shared Corp" } });
  const b = await onboardedUser({ fullName: "Meera Nair" });
  await act(a, b, "LIKE");
  const res = await act(b, a, "LIKE");
  return { a, b, matchId: res.body.data.match.matchId as string };
}

describe("matches API", () => {
  it("lists matches with the other user's safe profile", async () => {
    const { a, b, matchId } = await matchedPair();
    const res = await api().get("/api/v1/matches").set(bearer(a.token));
    expect(res.status).toBe(200);
    expect(res.body.data.pagination).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });
    const [m] = res.body.data.matches;
    expect(m).toMatchObject({ matchId, status: "active", endedAt: null, endedByMe: null });
    expect(m.user).toMatchObject({ userId: b.publicId, displayName: "Meera N." });
    expect(m.user).toHaveProperty("companyName"); // revealed after matching
    expect(typeof m.compatibilityScoreAtMatch).toBe("number");
    expectNoSecrets(res.body);
    expect(JSON.stringify(res.body)).not.toContain(b.email);

    const other = await api().get("/api/v1/matches").set(bearer(b.token));
    expect(other.body.data.matches[0].user.companyName).toBe("Shared Corp");
  });

  it("returns match detail with snapshot and live breakdown", async () => {
    const { a, matchId } = await matchedPair();
    const res = await api().get(`/api/v1/matches/${matchId}`).set(bearer(a.token));
    expect(res.status).toBe(200);
    expect(res.body.data.match.compatibility).toMatchObject({
      compatibilityScore: expect.any(Number),
      breakdown: expect.any(Object),
      strengths: expect.any(Array),
      potentialConflicts: expect.any(Array),
      explanation: expect.any(String),
    });
  });

  it("hides other people's matches (no IDOR)", async () => {
    const { matchId } = await matchedPair();
    const outsider = await onboardedUser();
    expect((await api().get(`/api/v1/matches/${matchId}`).set(bearer(outsider.token))).status).toBe(404);
    expect((await api().delete(`/api/v1/matches/${matchId}`).set(bearer(outsider.token))).status).toBe(404);
    expect((await api().get("/api/v1/matches/1").set(bearer(outsider.token))).status).toBe(422); // numeric ids rejected
    expect((await Match.findOne({ where: { publicId: matchId } }))!.status).toBe("active");
  });

  it("unmatching keeps the row, records who ended it and is idempotent", async () => {
    const { a, b, matchId } = await matchedPair();
    const res = await api().delete(`/api/v1/matches/${matchId}`).set(bearer(a.token));
    expect(res.status).toBe(200);
    expect(res.body.data.match).toMatchObject({ status: "unmatched", endedByMe: true });
    const again = await api().delete(`/api/v1/matches/${matchId}`).set(bearer(b.token));
    expect(again.body.data.match).toMatchObject({ status: "unmatched", endedByMe: false });

    const row = await Match.findOne({ where: { publicId: matchId } });
    expect(row!.status).toBe("unmatched");
    expect(Number(row!.endedByUserId)).toBe(a.id);

    // Active list hides it; status=all shows it.
    expect((await api().get("/api/v1/matches").set(bearer(b.token))).body.data.matches).toHaveLength(0);
    expect((await api().get("/api/v1/matches?status=all").set(bearer(b.token))).body.data.matches).toHaveLength(1);
    // The pair can't rematch.
    expect((await act(a, b, "LIKE")).body.code).toBe("ALREADY_MATCHED");
  });
});

describe("saved profiles", () => {
  it("saves, prevents duplicates, lists and removes", async () => {
    const me = await onboardedUser();
    const other = await onboardedUser();
    const url = `/api/v1/saved-profiles/${other.publicId}`;

    const first = await api().post(url).set(bearer(me.token));
    expect(first.status).toBe(201);
    expect(first.body.data.user.userId).toBe(other.publicId);
    const second = await api().post(url).set(bearer(me.token));
    expect(second.status).toBe(200);
    expect(await SavedProfile.count()).toBe(1);

    const list = await api().get("/api/v1/saved-profiles").set(bearer(me.token));
    expect(list.status).toBe(200);
    expect(list.body.data.profiles.map((p: { user: { userId: string } }) => p.user.userId)).toEqual([other.publicId]);
    expect(list.body.data.profiles[0].user.compatibility.compatibilityScore).toBe(100);
    expectNoSecrets(list.body);

    expect((await api().delete(url).set(bearer(me.token))).status).toBe(200);
    expect((await api().delete(url).set(bearer(me.token))).status).toBe(404);
    expect((await api().get("/api/v1/saved-profiles").set(bearer(me.token))).body.data.profiles).toEqual([]);
  });

  it("can't save yourself or an unavailable profile", async () => {
    const me = await onboardedUser({ profile: { budgetMin: 10000, budgetMax: 12000 } });
    const incompatible = await onboardedUser({ profile: { budgetMin: 25000, budgetMax: 30000 } });
    expect((await api().post(`/api/v1/saved-profiles/${me.publicId}`).set(bearer(me.token))).status).toBe(422);
    expect((await api().post(`/api/v1/saved-profiles/${incompatible.publicId}`).set(bearer(me.token))).status).toBe(404);
  });

  it("hides saved profiles once either user blocks the other", async () => {
    const me = await onboardedUser();
    const other = await onboardedUser();
    await api().post(`/api/v1/saved-profiles/${other.publicId}`).set(bearer(me.token));
    // A block row created outside the API (e.g. by moderation) is still respected by the list.
    await UserBlock.create({ blockerUserId: other.id, blockedUserId: me.id });
    const list = await api().get("/api/v1/saved-profiles").set(bearer(me.token));
    expect(list.body.data.profiles).toEqual([]);
    expect(list.body.data.pagination.total).toBe(0);
  });
});

describe("blocks API", () => {
  it("blocking ends the match, removes saved profiles and hides both users", async () => {
    const { a, b, matchId } = await matchedPair();
    await SavedProfile.bulkCreate([
      { userId: a.id, savedUserId: b.id },
      { userId: b.id, savedUserId: a.id },
    ]);

    const res = await api().post(`/api/v1/blocks/${b.publicId}`).set(bearer(a.token));
    expect(res.status).toBe(201);
    expect((await api().post(`/api/v1/blocks/${b.publicId}`).set(bearer(a.token))).status).toBe(200);

    expect((await Match.findOne({ where: { publicId: matchId } }))!.status).toBe("blocked");
    expect(await SavedProfile.count()).toBe(0);
    // Neither side can see the match anymore.
    expect((await api().get(`/api/v1/matches/${matchId}`).set(bearer(b.token))).status).toBe(404);
    expect((await api().get("/api/v1/matches?status=all").set(bearer(b.token))).body.data.matches).toEqual([]);
    expect((await api().get(`/api/v1/discovery/profiles/${a.publicId}`).set(bearer(b.token))).status).toBe(404);

    const list = await api().get("/api/v1/blocks").set(bearer(a.token));
    expect(list.body.data.blocks).toEqual([{ userId: b.publicId, displayName: "Meera N.", blockedAt: expect.any(String) }]);

    expect((await api().delete(`/api/v1/blocks/${b.publicId}`).set(bearer(a.token))).status).toBe(200);
    expect((await api().delete(`/api/v1/blocks/${b.publicId}`).set(bearer(a.token))).status).toBe(404);
    // Unblocking doesn't revive the match.
    expect((await Match.findOne({ where: { publicId: matchId } }))!.status).toBe("blocked");
  });

  it("blocked users can't like each other", async () => {
    const a = await onboardedUser();
    const b = await onboardedUser();
    await api().post(`/api/v1/blocks/${a.publicId}`).set(bearer(b.token));
    expect((await act(a, b, "LIKE")).status).toBe(404);
  });

  it("can't block yourself", async () => {
    const a = await onboardedUser();
    expect((await api().post(`/api/v1/blocks/${a.publicId}`).set(bearer(a.token))).status).toBe(422);
  });
});

describe("GET /api/v1/discovery/stats", () => {
  it("counts likes received, matches, profiles viewed and saved — for the requester only", async () => {
    const me = await onboardedUser();
    const fan1 = await onboardedUser();
    const fan2 = await onboardedUser();
    const blockedFan = await onboardedUser();
    await act(fan1, me, "LIKE");
    await act(fan2, me, "LIKE");
    await act(blockedFan, me, "LIKE");
    await act(me, fan1, "LIKE"); // match with fan1
    await api().post(`/api/v1/blocks/${blockedFan.publicId}`).set(bearer(me.token));
    await api().post(`/api/v1/saved-profiles/${fan2.publicId}`).set(bearer(me.token));
    await api().get(`/api/v1/discovery/profiles/${fan2.publicId}`).set(bearer(me.token));

    const res = await api().get("/api/v1/discovery/stats").set(bearer(me.token));
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      totalLikesReceived: 2,
      totalMatches: 1,
      totalProfilesViewed: 1,
      totalSavedProfiles: 1,
    });
    // fan2's stats show their own activity, not mine.
    const theirs = await api().get("/api/v1/discovery/stats").set(bearer(fan2.token));
    expect(theirs.body.data).toEqual({ totalLikesReceived: 0, totalMatches: 0, totalProfilesViewed: 0, totalSavedProfiles: 0 });
  });
});
