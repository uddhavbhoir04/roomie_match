import { describe, expect, it } from "vitest";

import { User, UserBlock } from "../src/models/index.js";
import {
  act,
  api,
  bearer,
  discover,
  discoveredIds,
  expectNoSecrets,
  onboardedUser,
  registerUser,
} from "./helpers.js";

describe("GET /api/v1/discovery — access", () => {
  it("requires authentication", async () => {
    const res = await api().get("/api/v1/discovery");
    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_TOKEN_MISSING");
  });

  it("requires a complete profile", async () => {
    const { token } = await registerUser();
    const res = await api().get("/api/v1/discovery").set(bearer(token));
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("PROFILE_INCOMPLETE");
  });

  it("returns compatible profiles with pagination, excluding the current user", async () => {
    const me = await onboardedUser();
    const other = await onboardedUser({ fullName: "Riya Kapoor" });
    const res = await discover(me);
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Discovery profiles fetched successfully");
    expect(discoveredIds(res)).toEqual([other.publicId]);
    expect(res.body.data.pagination).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });

    const card = res.body.data.profiles[0];
    expect(card.displayName).toBe("Riya K.");
    expect(card.compatibility.compatibilityScore).toBe(100);
    expect(Object.keys(card.compatibility.breakdown)).toHaveLength(9);
    expect(card.compatibility.explanation).toMatch(/You share similar/);
  });

  it("never exposes contact details, internal ids, preferences or secrets", async () => {
    const me = await onboardedUser();
    const other = await onboardedUser({ profile: { companyName: "Hidden Corp" } });
    const res = await discover(me);
    const json = JSON.stringify(res.body);
    expectNoSecrets(res.body);
    expect(json).not.toContain(other.email);
    expect(json).not.toContain(other.phone);
    expect(json).not.toContain("Hidden Corp"); // company only after a match
    const card = res.body.data.profiles[0];
    for (const key of ["id", "email", "phone", "isEmailVerified", "isPhoneVerified", "lastLoginAt", "preferences", "fullName"]) {
      expect(card).not.toHaveProperty(key);
    }
  });
});

describe("GET /api/v1/discovery — mandatory filters and hard constraints", () => {
  it("applies the budget filter (no overlap → excluded)", async () => {
    const me = await onboardedUser({ profile: { budgetMin: 15000, budgetMax: 20000 } });
    const overlap = await onboardedUser({ profile: { budgetMin: 19000, budgetMax: 26000 } });
    await onboardedUser({ profile: { budgetMin: 21000, budgetMax: 26000 } });
    expect(discoveredIds(await discover(me))).toEqual([overlap.publicId]);
  });

  it("requires at least one shared locality", async () => {
    const me = await onboardedUser({ profile: { preferredLocalities: ["powai"] } });
    const shared = await onboardedUser({ profile: { preferredLocalities: ["powai", "thane"] } });
    await onboardedUser({ profile: { preferredLocalities: ["bandra"] } });
    expect(discoveredIds(await discover(me))).toEqual([shared.publicId]);
  });

  it("returns nobody for another city and rejects unsupported cities", async () => {
    const me = await onboardedUser();
    await onboardedUser();
    const mumbai = await discover(me, "?city=Mumbai");
    expect(mumbai.body.data.pagination.total).toBe(1);
    const bad = await discover(me, "?city=Atlantis");
    expect(bad.status).toBe(422);
    expect(bad.body.errors[0].field).toBe("query.city");
  });

  it("enforces a non-negotiable in both directions", async () => {
    const nonSmokerStrict = await onboardedUser({
      preferences: [{ preferenceKey: "smoking_habit", preferenceValue: "never", importanceLevel: "very_important", isNonNegotiable: true }],
    });
    const smoker = await onboardedUser({ lifestyle: { smokingHabit: "regularly" } });
    const nonSmoker = await onboardedUser();

    expect(discoveredIds(await discover(nonSmokerStrict))).toEqual([nonSmoker.publicId]);
    // The smoker doesn't see the user who ruled them out either.
    expect(discoveredIds(await discover(smoker))).toEqual([nonSmoker.publicId]);
  });

  it("the same preference marked flexible only lowers the score", async () => {
    const me = await onboardedUser({
      preferences: [{ preferenceKey: "smoking_habit", preferenceValue: "never", importanceLevel: "flexible", isNonNegotiable: false }],
    });
    const smoker = await onboardedUser({ lifestyle: { smokingHabit: "regularly" } });
    const res = await discover(me);
    expect(discoveredIds(res)).toEqual([smoker.publicId]);
    expect(res.body.data.profiles[0].compatibility.compatibilityScore).toBeLessThan(100);
  });

  it("excludes incomplete, suspended and deleted users", async () => {
    const me = await onboardedUser();
    const suspended = await onboardedUser();
    const deleted = await onboardedUser();
    await registerUser(); // incomplete
    await User.update({ accountStatus: "suspended" }, { where: { id: suspended.id } });
    await User.destroy({ where: { id: deleted.id } }); // paranoid soft delete
    expect(discoveredIds(await discover(me))).toEqual([]);
  });

  it("excludes users blocked in either direction", async () => {
    const me = await onboardedUser();
    const blockedByMe = await onboardedUser();
    const blockedMe = await onboardedUser();
    const visible = await onboardedUser();
    await UserBlock.create({ blockerUserId: me.id, blockedUserId: blockedByMe.id });
    await UserBlock.create({ blockerUserId: blockedMe.id, blockedUserId: me.id });
    expect(discoveredIds(await discover(me))).toEqual([visible.publicId]);
  });

  it("excludes users already liked or passed", async () => {
    const me = await onboardedUser();
    const liked = await onboardedUser();
    const passed = await onboardedUser();
    const fresh = await onboardedUser();
    expect((await act(me, liked, "LIKE")).status).toBe(200);
    expect((await act(me, passed, "PASS")).status).toBe(200);
    expect(discoveredIds(await discover(me))).toEqual([fresh.publicId]);
    // Their decision about me doesn't hide them from me.
    expect(discoveredIds(await discover(liked))).toContain(me.publicId);
  });
});

describe("GET /api/v1/discovery — query filters, sorting, pagination", () => {
  it("filters by lifestyle values and compatibility range", async () => {
    const me = await onboardedUser();
    const remote = await onboardedUser({ lifestyle: { workMode: "remote" } });
    const lateOwl = await onboardedUser({ lifestyle: { sleepTime: "01:30", smokingHabit: "outside_only" } });

    expect(discoveredIds(await discover(me, "?workMode=remote"))).toEqual([remote.publicId]);
    expect(discoveredIds(await discover(me, "?sleepTime=late"))).toEqual([lateOwl.publicId]);
    expect(discoveredIds(await discover(me, "?smokingHabit=never,outside_only")).sort()).toEqual(
      [remote.publicId, lateOwl.publicId].sort(),
    );
    const high = await discover(me, "?minCompatibility=95");
    expect(discoveredIds(high)).toEqual([remote.publicId]);
    const low = await discover(me, "?maxCompatibility=94");
    expect(discoveredIds(low)).toEqual([lateOwl.publicId]);
  });

  it("filters by budget range and locality", async () => {
    const me = await onboardedUser({ profile: { budgetMin: 10000, budgetMax: 30000, preferredLocalities: ["powai", "thane"] } });
    const cheap = await onboardedUser({ profile: { budgetMin: 10000, budgetMax: 12000, preferredLocalities: ["thane"] } });
    const pricey = await onboardedUser({ profile: { budgetMin: 25000, budgetMax: 30000, preferredLocalities: ["powai"] } });
    expect(discoveredIds(await discover(me, "?maxBudget=15000"))).toEqual([cheap.publicId]);
    expect(discoveredIds(await discover(me, "?minBudget=20000"))).toEqual([pricey.publicId]);
    expect(discoveredIds(await discover(me, "?locality=powai"))).toEqual([pricey.publicId]);
  });

  it("sorts by compatibility (highest first)", async () => {
    const me = await onboardedUser();
    const close = await onboardedUser({ lifestyle: { sleepTime: "23:30" } });
    const far = await onboardedUser({ lifestyle: { sleepTime: "02:00", cleaningFrequency: "rarely" } });
    const twin = await onboardedUser();
    const res = await discover(me);
    expect(discoveredIds(res)).toEqual([twin.publicId, close.publicId, far.publicId]);
    const scores = res.body.data.profiles.map((p: { compatibility: { compatibilityScore: number } }) => p.compatibility.compatibilityScore);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
  });

  it("paginates without duplicates across pages", async () => {
    const me = await onboardedUser();
    const others = [];
    for (let i = 0; i < 5; i += 1) others.push(await onboardedUser());
    const p1 = await discover(me, "?limit=2&page=1");
    const p2 = await discover(me, "?limit=2&page=2");
    const p3 = await discover(me, "?limit=2&page=3");
    expect(p1.body.data.pagination).toEqual({ page: 1, limit: 2, total: 5, totalPages: 3 });
    const seen = [...discoveredIds(p1), ...discoveredIds(p2), ...discoveredIds(p3)];
    expect(seen).toHaveLength(5);
    expect(new Set(seen).size).toBe(5);
    expect(seen.sort()).toEqual(others.map((o) => o.publicId).sort());
  });

  it("validates query parameters", async () => {
    const me = await onboardedUser();
    for (const q of ["?limit=500", "?page=0", "?minBudget=5000&maxBudget=1000", "?smokingHabit=sometimes", "?sortBy=random"]) {
      const res = await discover(me, q);
      expect(res.status, q).toBe(422);
    }
  });
});

describe("GET /api/v1/discovery/profiles/:userId", () => {
  it("returns one profile with compatibility and records the view once per pair", async () => {
    const me = await onboardedUser();
    const other = await onboardedUser();
    for (let i = 0; i < 3; i += 1) {
      const res = await api().get(`/api/v1/discovery/profiles/${other.publicId}`).set(bearer(me.token));
      expect(res.status).toBe(200);
      expect(res.body.data.profile.userId).toBe(other.publicId);
      expect(res.body.data).toMatchObject({ myAction: null, isSaved: false, matchId: null });
    }
    const stats = await api().get("/api/v1/discovery/stats").set(bearer(me.token));
    expect(stats.body.data.totalProfilesViewed).toBe(1);
  });

  it("gives the same 404 for unknown, blocked, incompatible and incomplete users", async () => {
    const me = await onboardedUser({
      preferences: [{ preferenceKey: "smoking_habit", preferenceValue: "never", importanceLevel: "important", isNonNegotiable: true }],
    });
    const smoker = await onboardedUser({ lifestyle: { smokingHabit: "regularly" } });
    const blocked = await onboardedUser();
    const incomplete = await registerUser();
    await UserBlock.create({ blockerUserId: blocked.id, blockedUserId: me.id });

    const ids = [smoker.publicId, blocked.publicId, incomplete.user.id, "6f1c1f1e-0000-4000-8000-000000000000"];
    const bodies = [];
    for (const id of ids) {
      const res = await api().get(`/api/v1/discovery/profiles/${id}`).set(bearer(me.token));
      expect(res.status, id).toBe(404);
      bodies.push(res.body.message);
    }
    expect(new Set(bodies).size).toBe(1);
  });

  it("rejects non-UUID ids", async () => {
    const me = await onboardedUser();
    const res = await api().get("/api/v1/discovery/profiles/25").set(bearer(me.token));
    expect(res.status).toBe(422);
  });
});
