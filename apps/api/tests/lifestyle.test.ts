import { describe, expect, it } from "vitest";

import { LifestylePreference } from "../src/models/index.js";
import { api, bearer, registerUser, validLifestyle } from "./helpers.js";

describe("Lifestyle questionnaire", () => {
  it("requires authentication", async () => {
    const responses = await Promise.all([
      api().post("/api/v1/lifestyle").send(validLifestyle()),
      api().get("/api/v1/lifestyle/me"),
      api().put("/api/v1/lifestyle/me").send({ workMode: "remote" }),
      api().post("/api/v1/lifestyle/preferences").send({ preferences: [] }),
      api().get("/api/v1/lifestyle/preferences"),
    ]);
    for (const res of responses) expect(res.status).toBe(401);
  });

  it("POST /lifestyle saves the spec example and GET returns it", async () => {
    const { token } = await registerUser();
    const created = await api().post("/api/v1/lifestyle").set(bearer(token)).send(validLifestyle());

    expect(created.status).toBe(201);
    expect(created.body.data.lifestyle).toMatchObject({ ...validLifestyle(), temperaturePreference: null, hobbies: [] });

    const fetched = await api().get("/api/v1/lifestyle/me").set(bearer(token));
    expect(fetched.status).toBe(200);
    expect(fetched.body.data.lifestyle.sleepTime).toBe("23:00");
    expect(fetched.body.data.lifestyle.wakeUpTime).toBe("07:00");
  });

  it("POST again replaces the answers (200)", async () => {
    const { token } = await registerUser();
    await api().post("/api/v1/lifestyle").set(bearer(token)).send({ ...validLifestyle(), hobbies: ["Chess", "chess", "Music"] });
    const res = await api().post("/api/v1/lifestyle").set(bearer(token)).send({ ...validLifestyle(), workMode: "remote" });
    expect(res.status).toBe(200);
    expect(res.body.data.lifestyle.workMode).toBe("remote");
    expect(res.body.data.lifestyle.hobbies).toEqual([]);
  });

  it("normalises hobbies (trim, lowercase, dedupe)", async () => {
    const { token } = await registerUser();
    const res = await api()
      .post("/api/v1/lifestyle")
      .set(bearer(token))
      .send({ ...validLifestyle(), hobbies: [" Chess ", "chess", "Music"] });
    expect(res.body.data.lifestyle.hobbies).toEqual(["chess", "music"]);
  });

  it("PUT /lifestyle/me returns 404 before the questionnaire exists, then updates partially", async () => {
    const { token } = await registerUser();
    const missing = await api().put("/api/v1/lifestyle/me").set(bearer(token)).send({ workMode: "remote" });
    expect(missing.status).toBe(404);

    await api().post("/api/v1/lifestyle").set(bearer(token)).send(validLifestyle());
    const res = await api()
      .put("/api/v1/lifestyle/me")
      .set(bearer(token))
      .send({ sleepTime: "22:15", temperaturePreference: "cool" });
    expect(res.status).toBe(200);
    expect(res.body.data.lifestyle).toMatchObject({ sleepTime: "22:15", temperaturePreference: "cool", workMode: "hybrid" });
  });

  it("returns 422 for invalid enums, times and missing fields", async () => {
    const { token } = await registerUser();
    const res = await api()
      .post("/api/v1/lifestyle")
      .set(bearer(token))
      .send({ ...validLifestyle(), sleepTime: "25:00", smokingHabit: "chain", noisePreference: undefined });
    expect(res.status).toBe(422);
    const fields = res.body.errors.map((e: { field: string }) => e.field);
    expect(fields).toEqual(expect.arrayContaining(["sleepTime", "smokingHabit", "noisePreference"]));
  });
});

describe("Lifestyle preferences", () => {
  const specExample = {
    preferences: [
      { preferenceKey: "sleep_time", preferenceValue: "23:00", importanceLevel: "very_important", isNonNegotiable: true },
      { preferenceKey: "cleaning_frequency", preferenceValue: "daily", importanceLevel: "important", isNonNegotiable: false },
    ],
  };

  it("saves the spec example and returns it from GET", async () => {
    const { token } = await registerUser();
    const saved = await api().post("/api/v1/lifestyle/preferences").set(bearer(token)).send(specExample);

    expect(saved.status).toBe(200);
    expect(saved.body.message).toBe("Lifestyle preferences saved successfully");
    expect(saved.body.data.preferences).toHaveLength(2);

    const fetched = await api().get("/api/v1/lifestyle/preferences").set(bearer(token));
    // Returned in questionnaire order (ENUM definition order), not alphabetically.
    expect(fetched.body.data.preferences).toEqual([
      expect.objectContaining({ preferenceKey: "sleep_time", preferenceValue: "23:00", importanceLevel: "very_important", isNonNegotiable: true }),
      expect.objectContaining({ preferenceKey: "cleaning_frequency", preferenceValue: "daily", importanceLevel: "important", isNonNegotiable: false }),
    ]);
  });

  it("upserts by key, supports lists and ranges, and leaves other keys untouched", async () => {
    const { token } = await registerUser();
    await api().post("/api/v1/lifestyle/preferences").set(bearer(token)).send(specExample);

    const res = await api()
      .post("/api/v1/lifestyle/preferences")
      .set(bearer(token))
      .send({
        preferences: [
          { preferenceKey: "sleep_time", preferenceValue: "22:30", importanceLevel: "flexible" },
          { preferenceKey: "food_preference", preferenceValue: ["vegetarian", "vegan", "vegan"] },
          { preferenceKey: "roommate_age_range", preferenceValue: { min: 22, max: 30 }, isNonNegotiable: true },
        ],
      });

    expect(res.status).toBe(200);
    const byKey = Object.fromEntries(res.body.data.preferences.map((p: { preferenceKey: string }) => [p.preferenceKey, p]));
    expect(Object.keys(byKey).sort()).toEqual(["cleaning_frequency", "food_preference", "roommate_age_range", "sleep_time"]);
    expect(byKey.sleep_time).toMatchObject({ preferenceValue: "22:30", importanceLevel: "flexible", isNonNegotiable: false });
    expect(byKey.food_preference.preferenceValue).toEqual(["vegetarian", "vegan"]);
    expect(byKey.food_preference.importanceLevel).toBe("important");
    expect(byKey.roommate_age_range.preferenceValue).toEqual({ min: 22, max: 30 });
    expect(await LifestylePreference.count()).toBe(4);
  });

  it("rejects duplicate keys, unknown keys and values that don't fit the key", async () => {
    const { token } = await registerUser();
    const cases = [
      { preferences: [specExample.preferences[0], specExample.preferences[0]] },
      { preferences: [{ preferenceKey: "astrology_sign", preferenceValue: "leo" }] },
      { preferences: [{ preferenceKey: "sleep_time", preferenceValue: "late" }] },
      { preferences: [{ preferenceKey: "smoking_habit", preferenceValue: "chain_smoker" }] },
      { preferences: [{ preferenceKey: "roommate_age_range", preferenceValue: { min: 30, max: 22 } }] },
      { preferences: [{ preferenceKey: "sleep_time", preferenceValue: "23:00", importanceLevel: "critical" }] },
      { preferences: [] },
    ];
    for (const body of cases) {
      const res = await api().post("/api/v1/lifestyle/preferences").set(bearer(token)).send(body);
      expect(res.status, JSON.stringify(body)).toBe(422);
    }
    expect(await LifestylePreference.count()).toBe(0);
  });

  it("is atomic: one invalid item saves nothing", async () => {
    const { token } = await registerUser();
    const res = await api()
      .post("/api/v1/lifestyle/preferences")
      .set(bearer(token))
      .send({ preferences: [specExample.preferences[0], { preferenceKey: "noise_preference", preferenceValue: "silent" }] });
    expect(res.status).toBe(422);
    expect(res.body.errors[0].field).toBe("preferences.1.preferenceValue");
    expect(await LifestylePreference.count()).toBe(0);
  });

  it("keeps each user's preferences separate", async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    await api().post("/api/v1/lifestyle/preferences").set(bearer(alice.token)).send(specExample);
    const bobPrefs = await api().get("/api/v1/lifestyle/preferences").set(bearer(bob.token));
    expect(bobPrefs.body.data.preferences).toEqual([]);
  });
});
