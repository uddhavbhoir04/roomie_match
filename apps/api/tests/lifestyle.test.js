"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const index_js_1 = require("../src/models/index.js");
const helpers_js_1 = require("./helpers.js");
(0, vitest_1.describe)("Lifestyle questionnaire", () => {
    (0, vitest_1.it)("requires authentication", async () => {
        const responses = await Promise.all([
            (0, helpers_js_1.api)().post("/api/v1/lifestyle").send((0, helpers_js_1.validLifestyle)()),
            (0, helpers_js_1.api)().get("/api/v1/lifestyle/me"),
            (0, helpers_js_1.api)().put("/api/v1/lifestyle/me").send({ workMode: "remote" }),
            (0, helpers_js_1.api)().post("/api/v1/lifestyle/preferences").send({ preferences: [] }),
            (0, helpers_js_1.api)().get("/api/v1/lifestyle/preferences"),
        ]);
        for (const res of responses)
            (0, vitest_1.expect)(res.status).toBe(401);
    });
    (0, vitest_1.it)("POST /lifestyle saves the spec example and GET returns it", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        const created = await (0, helpers_js_1.api)().post("/api/v1/lifestyle").set((0, helpers_js_1.bearer)(token)).send((0, helpers_js_1.validLifestyle)());
        (0, vitest_1.expect)(created.status).toBe(201);
        (0, vitest_1.expect)(created.body.data.lifestyle).toMatchObject({ ...(0, helpers_js_1.validLifestyle)(), temperaturePreference: null, hobbies: [] });
        const fetched = await (0, helpers_js_1.api)().get("/api/v1/lifestyle/me").set((0, helpers_js_1.bearer)(token));
        (0, vitest_1.expect)(fetched.status).toBe(200);
        (0, vitest_1.expect)(fetched.body.data.lifestyle.sleepTime).toBe("23:00");
        (0, vitest_1.expect)(fetched.body.data.lifestyle.wakeUpTime).toBe("07:00");
    });
    (0, vitest_1.it)("POST again replaces the answers (200)", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        await (0, helpers_js_1.api)().post("/api/v1/lifestyle").set((0, helpers_js_1.bearer)(token)).send({ ...(0, helpers_js_1.validLifestyle)(), hobbies: ["Chess", "chess", "Music"] });
        const res = await (0, helpers_js_1.api)().post("/api/v1/lifestyle").set((0, helpers_js_1.bearer)(token)).send({ ...(0, helpers_js_1.validLifestyle)(), workMode: "remote" });
        (0, vitest_1.expect)(res.status).toBe(200);
        (0, vitest_1.expect)(res.body.data.lifestyle.workMode).toBe("remote");
        (0, vitest_1.expect)(res.body.data.lifestyle.hobbies).toEqual([]);
    });
    (0, vitest_1.it)("normalises hobbies (trim, lowercase, dedupe)", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        const res = await (0, helpers_js_1.api)()
            .post("/api/v1/lifestyle")
            .set((0, helpers_js_1.bearer)(token))
            .send({ ...(0, helpers_js_1.validLifestyle)(), hobbies: [" Chess ", "chess", "Music"] });
        (0, vitest_1.expect)(res.body.data.lifestyle.hobbies).toEqual(["chess", "music"]);
    });
    (0, vitest_1.it)("PUT /lifestyle/me returns 404 before the questionnaire exists, then updates partially", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        const missing = await (0, helpers_js_1.api)().put("/api/v1/lifestyle/me").set((0, helpers_js_1.bearer)(token)).send({ workMode: "remote" });
        (0, vitest_1.expect)(missing.status).toBe(404);
        await (0, helpers_js_1.api)().post("/api/v1/lifestyle").set((0, helpers_js_1.bearer)(token)).send((0, helpers_js_1.validLifestyle)());
        const res = await (0, helpers_js_1.api)()
            .put("/api/v1/lifestyle/me")
            .set((0, helpers_js_1.bearer)(token))
            .send({ sleepTime: "22:15", temperaturePreference: "cool" });
        (0, vitest_1.expect)(res.status).toBe(200);
        (0, vitest_1.expect)(res.body.data.lifestyle).toMatchObject({ sleepTime: "22:15", temperaturePreference: "cool", workMode: "hybrid" });
    });
    (0, vitest_1.it)("returns 422 for invalid enums, times and missing fields", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        const res = await (0, helpers_js_1.api)()
            .post("/api/v1/lifestyle")
            .set((0, helpers_js_1.bearer)(token))
            .send({ ...(0, helpers_js_1.validLifestyle)(), sleepTime: "25:00", smokingHabit: "chain", noisePreference: undefined });
        (0, vitest_1.expect)(res.status).toBe(422);
        const fields = res.body.errors.map((e) => e.field);
        (0, vitest_1.expect)(fields).toEqual(vitest_1.expect.arrayContaining(["sleepTime", "smokingHabit", "noisePreference"]));
    });
});
(0, vitest_1.describe)("Lifestyle preferences", () => {
    const specExample = {
        preferences: [
            { preferenceKey: "sleep_time", preferenceValue: "23:00", importanceLevel: "very_important", isNonNegotiable: true },
            { preferenceKey: "cleaning_frequency", preferenceValue: "daily", importanceLevel: "important", isNonNegotiable: false },
        ],
    };
    (0, vitest_1.it)("saves the spec example and returns it from GET", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        const saved = await (0, helpers_js_1.api)().post("/api/v1/lifestyle/preferences").set((0, helpers_js_1.bearer)(token)).send(specExample);
        (0, vitest_1.expect)(saved.status).toBe(200);
        (0, vitest_1.expect)(saved.body.message).toBe("Lifestyle preferences saved successfully");
        (0, vitest_1.expect)(saved.body.data.preferences).toHaveLength(2);
        const fetched = await (0, helpers_js_1.api)().get("/api/v1/lifestyle/preferences").set((0, helpers_js_1.bearer)(token));
        // Returned in questionnaire order (ENUM definition order), not alphabetically.
        (0, vitest_1.expect)(fetched.body.data.preferences).toEqual([
            vitest_1.expect.objectContaining({ preferenceKey: "sleep_time", preferenceValue: "23:00", importanceLevel: "very_important", isNonNegotiable: true }),
            vitest_1.expect.objectContaining({ preferenceKey: "cleaning_frequency", preferenceValue: "daily", importanceLevel: "important", isNonNegotiable: false }),
        ]);
    });
    (0, vitest_1.it)("upserts by key, supports lists and ranges, and leaves other keys untouched", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        await (0, helpers_js_1.api)().post("/api/v1/lifestyle/preferences").set((0, helpers_js_1.bearer)(token)).send(specExample);
        const res = await (0, helpers_js_1.api)()
            .post("/api/v1/lifestyle/preferences")
            .set((0, helpers_js_1.bearer)(token))
            .send({
            preferences: [
                { preferenceKey: "sleep_time", preferenceValue: "22:30", importanceLevel: "flexible" },
                { preferenceKey: "food_preference", preferenceValue: ["vegetarian", "vegan", "vegan"] },
                { preferenceKey: "roommate_age_range", preferenceValue: { min: 22, max: 30 }, isNonNegotiable: true },
            ],
        });
        (0, vitest_1.expect)(res.status).toBe(200);
        const byKey = Object.fromEntries(res.body.data.preferences.map((p) => [p.preferenceKey, p]));
        (0, vitest_1.expect)(Object.keys(byKey).sort()).toEqual(["cleaning_frequency", "food_preference", "roommate_age_range", "sleep_time"]);
        (0, vitest_1.expect)(byKey.sleep_time).toMatchObject({ preferenceValue: "22:30", importanceLevel: "flexible", isNonNegotiable: false });
        (0, vitest_1.expect)(byKey.food_preference.preferenceValue).toEqual(["vegetarian", "vegan"]);
        (0, vitest_1.expect)(byKey.food_preference.importanceLevel).toBe("important");
        (0, vitest_1.expect)(byKey.roommate_age_range.preferenceValue).toEqual({ min: 22, max: 30 });
        (0, vitest_1.expect)(await index_js_1.LifestylePreference.count()).toBe(4);
    });
    (0, vitest_1.it)("rejects duplicate keys, unknown keys and values that don't fit the key", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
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
            const res = await (0, helpers_js_1.api)().post("/api/v1/lifestyle/preferences").set((0, helpers_js_1.bearer)(token)).send(body);
            (0, vitest_1.expect)(res.status, JSON.stringify(body)).toBe(422);
        }
        (0, vitest_1.expect)(await index_js_1.LifestylePreference.count()).toBe(0);
    });
    (0, vitest_1.it)("is atomic: one invalid item saves nothing", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        const res = await (0, helpers_js_1.api)()
            .post("/api/v1/lifestyle/preferences")
            .set((0, helpers_js_1.bearer)(token))
            .send({ preferences: [specExample.preferences[0], { preferenceKey: "noise_preference", preferenceValue: "silent" }] });
        (0, vitest_1.expect)(res.status).toBe(422);
        (0, vitest_1.expect)(res.body.errors[0].field).toBe("preferences.1.preferenceValue");
        (0, vitest_1.expect)(await index_js_1.LifestylePreference.count()).toBe(0);
    });
    (0, vitest_1.it)("keeps each user's preferences separate", async () => {
        const alice = await (0, helpers_js_1.registerUser)();
        const bob = await (0, helpers_js_1.registerUser)();
        await (0, helpers_js_1.api)().post("/api/v1/lifestyle/preferences").set((0, helpers_js_1.bearer)(alice.token)).send(specExample);
        const bobPrefs = await (0, helpers_js_1.api)().get("/api/v1/lifestyle/preferences").set((0, helpers_js_1.bearer)(bob.token));
        (0, vitest_1.expect)(bobPrefs.body.data.preferences).toEqual([]);
    });
});
