import { describe, expect, it } from "vitest";

import { UserProfile } from "../src/models/index.js";
import { api, bearer, expectNoSecrets, registerUser, validLifestyle, validProfile } from "./helpers.js";

describe("Profile APIs", () => {
  it("requires authentication on every profile route", async () => {
    const responses = await Promise.all([
      api().get("/api/v1/profile/me"),
      api().post("/api/v1/profile").send(validProfile()),
      api().put("/api/v1/profile/me").send({ age: 30 }),
      api().get("/api/v1/profile/completion"),
    ]);
    for (const res of responses) {
      expect(res.status).toBe(401);
      expect(res.body.code).toBe("AUTH_TOKEN_MISSING");
    }
  });

  it("GET /profile/me returns the empty profile created at registration", async () => {
    const { token, user } = await registerUser({ fullName: "Asha Verma" });
    const res = await api().get("/api/v1/profile/me").set(bearer(token));

    expect(res.status).toBe(200);
    expect(res.body.data.profile).toMatchObject({
      userId: user.id,
      fullName: "Asha Verma",
      age: null,
      city: null,
      preferredLocalities: [],
      currency: "INR",
      profileCompletionPercentage: 0,
    });
    expectNoSecrets(res.body);
  });

  it("POST /profile saves the full onboarding profile", async () => {
    const { token } = await registerUser();
    const body = validProfile();
    const res = await api().post("/api/v1/profile").set(bearer(token)).send(body);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Profile saved successfully");
    const { profile } = res.body.data;
    expect(profile).toMatchObject({ ...body, currency: "INR" });
    // basic (25) + budget (15) + location (15)
    expect(profile.profileCompletionPercentage).toBe(55);
  });

  it("POST /profile returns 422 listing every missing required field", async () => {
    const { token } = await registerUser();
    const res = await api().post("/api/v1/profile").set(bearer(token)).send({ age: 27 });
    expect(res.status).toBe(422);
    const fields = res.body.errors.map((e: { field: string }) => e.field);
    expect(fields).toEqual(
      expect.arrayContaining(["gender", "occupation", "foodPreference", "roomRequirement", "moveInDate", "budgetMin", "budgetMax", "city", "preferredLocalities"]),
    );
  });

  it("PUT /profile/me updates only the provided fields, including fullName", async () => {
    const { token } = await registerUser();
    await api().post("/api/v1/profile").set(bearer(token)).send(validProfile());

    const res = await api()
      .put("/api/v1/profile/me")
      .set(bearer(token))
      .send({ fullName: "Renamed User", bio: "Updated bio", budgetMax: 25000 });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Profile updated successfully");
    expect(res.body.data.profile).toMatchObject({
      fullName: "Renamed User",
      bio: "Updated bio",
      budgetMin: 15000,
      budgetMax: 25000,
      occupation: "Software Engineer",
    });
  });

  it("PUT /profile/me keeps the budget ordered against stored values", async () => {
    const { token } = await registerUser();
    await api().post("/api/v1/profile").set(bearer(token)).send(validProfile());
    const res = await api().put("/api/v1/profile/me").set(bearer(token)).send({ budgetMin: 30000 });
    expect(res.status).toBe(422);
    expect(res.body.errors[0].field).toBe("budgetMin");
  });

  it("rejects unsupported localities and cities", async () => {
    const { token } = await registerUser();
    const badLocality = await api()
      .post("/api/v1/profile")
      .set(bearer(token))
      .send({ ...validProfile(), preferredLocalities: ["powai", "atlantis"] });
    expect(badLocality.status).toBe(422);
    expect(badLocality.body.errors[0].message).toMatch(/atlantis/);

    const badCity = await api().put("/api/v1/profile/me").set(bearer(token)).send({ city: "gotham" });
    expect(badCity.status).toBe(422);
  });

  it("rejects an empty update, an under-18 age and a past move-in date", async () => {
    const { token } = await registerUser();
    for (const body of [{}, { age: 17 }, { moveInDate: "2020-01-01" }]) {
      const res = await api().put("/api/v1/profile/me").set(bearer(token)).send(body);
      expect(res.status).toBe(422);
    }
  });

  it("prevents unauthorised updates: an injected userId is rejected and other users are untouched", async () => {
    const alice = await registerUser({ fullName: "Alice Example" });
    const bob = await registerUser({ fullName: "Bob Example" });
    await api().post("/api/v1/profile").set(bearer(bob.token)).send(validProfile());

    const attack = await api()
      .put("/api/v1/profile/me")
      .set(bearer(alice.token))
      .send({ userId: bob.user.id, bio: "hacked" });
    expect(attack.status).toBe(422);
    expect(attack.body.errors[0].message).toMatch(/userId/);

    // Alice's own update only ever touches Alice.
    await api().put("/api/v1/profile/me").set(bearer(alice.token)).send({ bio: "Alice bio" });
    const bobProfile = await api().get("/api/v1/profile/me").set(bearer(bob.token));
    expect(bobProfile.body.data.profile.bio).toBe(validProfile().bio);
    expect(bobProfile.body.data.profile.fullName).toBe("Bob Example");
  });

  it("does not let clients set their completion percentage", async () => {
    const { token } = await registerUser();
    const res = await api().put("/api/v1/profile/me").set(bearer(token)).send({ profileCompletionPercentage: 100 });
    expect(res.status).toBe(422);
    const stored = await UserProfile.findOne();
    expect(stored!.profileCompletionPercentage).toBe(0);
  });
});

describe("GET /api/v1/profile/completion", () => {
  it("reports sections and reaches 100% when everything is filled", async () => {
    const { token } = await registerUser();

    const empty = await api().get("/api/v1/profile/completion").set(bearer(token));
    expect(empty.status).toBe(200);
    expect(empty.body.data).toMatchObject({
      completionPercentage: 0,
      completedSections: [],
      missingSections: ["basic_profile", "budget", "location", "lifestyle", "preferences"],
    });

    await api().post("/api/v1/profile").set(bearer(token)).send(validProfile());
    await api().post("/api/v1/lifestyle").set(bearer(token)).send(validLifestyle());
    const partial = await api().get("/api/v1/profile/completion").set(bearer(token));
    expect(partial.body.data.completionPercentage).toBe(90);
    expect(partial.body.data.missingSections).toEqual(["preferences"]);

    await api()
      .post("/api/v1/lifestyle/preferences")
      .set(bearer(token))
      .send({
        preferences: [
          { preferenceKey: "smoking_habit", preferenceValue: "never", importanceLevel: "very_important", isNonNegotiable: true },
          { preferenceKey: "sleep_time", preferenceValue: "23:00" },
          { preferenceKey: "cleaning_frequency", preferenceValue: ["daily", "every_few_days"] },
        ],
      });
    const full = await api().get("/api/v1/profile/completion").set(bearer(token));
    expect(full.body.data.completionPercentage).toBe(100);
    expect(full.body.data.missingSections).toEqual([]);

    const profile = await api().get("/api/v1/profile/me").set(bearer(token));
    expect(profile.body.data.profile.profileCompletionPercentage).toBe(100);
  });
});
