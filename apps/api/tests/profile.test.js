"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const index_js_1 = require("../src/models/index.js");
const helpers_js_1 = require("./helpers.js");
(0, vitest_1.describe)("Profile APIs", () => {
    (0, vitest_1.it)("requires authentication on every profile route", async () => {
        const responses = await Promise.all([
            (0, helpers_js_1.api)().get("/api/v1/profile/me"),
            (0, helpers_js_1.api)().post("/api/v1/profile").send((0, helpers_js_1.validProfile)()),
            (0, helpers_js_1.api)().put("/api/v1/profile/me").send({ age: 30 }),
            (0, helpers_js_1.api)().get("/api/v1/profile/completion"),
        ]);
        for (const res of responses) {
            (0, vitest_1.expect)(res.status).toBe(401);
            (0, vitest_1.expect)(res.body.code).toBe("AUTH_TOKEN_MISSING");
        }
    });
    (0, vitest_1.it)("GET /profile/me returns the empty profile created at registration", async () => {
        const { token, user } = await (0, helpers_js_1.registerUser)({ fullName: "Asha Verma" });
        const res = await (0, helpers_js_1.api)().get("/api/v1/profile/me").set((0, helpers_js_1.bearer)(token));
        (0, vitest_1.expect)(res.status).toBe(200);
        (0, vitest_1.expect)(res.body.data.profile).toMatchObject({
            userId: user.id,
            fullName: "Asha Verma",
            age: null,
            city: null,
            preferredLocalities: [],
            currency: "INR",
            profileCompletionPercentage: 0,
        });
        (0, helpers_js_1.expectNoSecrets)(res.body);
    });
    (0, vitest_1.it)("POST /profile saves the full onboarding profile", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        const body = (0, helpers_js_1.validProfile)();
        const res = await (0, helpers_js_1.api)().post("/api/v1/profile").set((0, helpers_js_1.bearer)(token)).send(body);
        (0, vitest_1.expect)(res.status).toBe(200);
        (0, vitest_1.expect)(res.body.message).toBe("Profile saved successfully");
        const { profile } = res.body.data;
        (0, vitest_1.expect)(profile).toMatchObject({ ...body, currency: "INR" });
        // basic (25) + budget (15) + location (15)
        (0, vitest_1.expect)(profile.profileCompletionPercentage).toBe(55);
    });
    (0, vitest_1.it)("POST /profile returns 422 listing every missing required field", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        const res = await (0, helpers_js_1.api)().post("/api/v1/profile").set((0, helpers_js_1.bearer)(token)).send({ age: 27 });
        (0, vitest_1.expect)(res.status).toBe(422);
        const fields = res.body.errors.map((e) => e.field);
        (0, vitest_1.expect)(fields).toEqual(vitest_1.expect.arrayContaining(["gender", "occupation", "foodPreference", "roomRequirement", "moveInDate", "budgetMin", "budgetMax", "city", "preferredLocalities"]));
    });
    (0, vitest_1.it)("PUT /profile/me updates only the provided fields, including fullName", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        await (0, helpers_js_1.api)().post("/api/v1/profile").set((0, helpers_js_1.bearer)(token)).send((0, helpers_js_1.validProfile)());
        const res = await (0, helpers_js_1.api)()
            .put("/api/v1/profile/me")
            .set((0, helpers_js_1.bearer)(token))
            .send({ fullName: "Renamed User", bio: "Updated bio", budgetMax: 25000 });
        (0, vitest_1.expect)(res.status).toBe(200);
        (0, vitest_1.expect)(res.body.message).toBe("Profile updated successfully");
        (0, vitest_1.expect)(res.body.data.profile).toMatchObject({
            fullName: "Renamed User",
            bio: "Updated bio",
            budgetMin: 15000,
            budgetMax: 25000,
            occupation: "Software Engineer",
        });
    });
    (0, vitest_1.it)("PUT /profile/me keeps the budget ordered against stored values", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        await (0, helpers_js_1.api)().post("/api/v1/profile").set((0, helpers_js_1.bearer)(token)).send((0, helpers_js_1.validProfile)());
        const res = await (0, helpers_js_1.api)().put("/api/v1/profile/me").set((0, helpers_js_1.bearer)(token)).send({ budgetMin: 30000 });
        (0, vitest_1.expect)(res.status).toBe(422);
        (0, vitest_1.expect)(res.body.errors[0].field).toBe("budgetMin");
    });
    (0, vitest_1.it)("rejects unsupported localities and cities", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        const badLocality = await (0, helpers_js_1.api)()
            .post("/api/v1/profile")
            .set((0, helpers_js_1.bearer)(token))
            .send({ ...(0, helpers_js_1.validProfile)(), preferredLocalities: ["powai", "atlantis"] });
        (0, vitest_1.expect)(badLocality.status).toBe(422);
        (0, vitest_1.expect)(badLocality.body.errors[0].message).toMatch(/atlantis/);
        const badCity = await (0, helpers_js_1.api)().put("/api/v1/profile/me").set((0, helpers_js_1.bearer)(token)).send({ city: "gotham" });
        (0, vitest_1.expect)(badCity.status).toBe(422);
    });
    (0, vitest_1.it)("rejects an empty update, an under-18 age and a past move-in date", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        for (const body of [{}, { age: 17 }, { moveInDate: "2020-01-01" }]) {
            const res = await (0, helpers_js_1.api)().put("/api/v1/profile/me").set((0, helpers_js_1.bearer)(token)).send(body);
            (0, vitest_1.expect)(res.status).toBe(422);
        }
    });
    (0, vitest_1.it)("prevents unauthorised updates: an injected userId is rejected and other users are untouched", async () => {
        const alice = await (0, helpers_js_1.registerUser)({ fullName: "Alice Example" });
        const bob = await (0, helpers_js_1.registerUser)({ fullName: "Bob Example" });
        await (0, helpers_js_1.api)().post("/api/v1/profile").set((0, helpers_js_1.bearer)(bob.token)).send((0, helpers_js_1.validProfile)());
        const attack = await (0, helpers_js_1.api)()
            .put("/api/v1/profile/me")
            .set((0, helpers_js_1.bearer)(alice.token))
            .send({ userId: bob.user.id, bio: "hacked" });
        (0, vitest_1.expect)(attack.status).toBe(422);
        (0, vitest_1.expect)(attack.body.errors[0].message).toMatch(/userId/);
        // Alice's own update only ever touches Alice.
        await (0, helpers_js_1.api)().put("/api/v1/profile/me").set((0, helpers_js_1.bearer)(alice.token)).send({ bio: "Alice bio" });
        const bobProfile = await (0, helpers_js_1.api)().get("/api/v1/profile/me").set((0, helpers_js_1.bearer)(bob.token));
        (0, vitest_1.expect)(bobProfile.body.data.profile.bio).toBe((0, helpers_js_1.validProfile)().bio);
        (0, vitest_1.expect)(bobProfile.body.data.profile.fullName).toBe("Bob Example");
    });
    (0, vitest_1.it)("does not let clients set their completion percentage", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        const res = await (0, helpers_js_1.api)().put("/api/v1/profile/me").set((0, helpers_js_1.bearer)(token)).send({ profileCompletionPercentage: 100 });
        (0, vitest_1.expect)(res.status).toBe(422);
        const stored = await index_js_1.UserProfile.findOne();
        (0, vitest_1.expect)(stored.profileCompletionPercentage).toBe(0);
    });
});
(0, vitest_1.describe)("GET /api/v1/profile/completion", () => {
    (0, vitest_1.it)("reports sections and reaches 100% when everything is filled", async () => {
        const { token } = await (0, helpers_js_1.registerUser)();
        const empty = await (0, helpers_js_1.api)().get("/api/v1/profile/completion").set((0, helpers_js_1.bearer)(token));
        (0, vitest_1.expect)(empty.status).toBe(200);
        (0, vitest_1.expect)(empty.body.data).toMatchObject({
            completionPercentage: 0,
            completedSections: [],
            missingSections: ["basic_profile", "budget", "location", "lifestyle", "preferences"],
        });
        await (0, helpers_js_1.api)().post("/api/v1/profile").set((0, helpers_js_1.bearer)(token)).send((0, helpers_js_1.validProfile)());
        await (0, helpers_js_1.api)().post("/api/v1/lifestyle").set((0, helpers_js_1.bearer)(token)).send((0, helpers_js_1.validLifestyle)());
        const partial = await (0, helpers_js_1.api)().get("/api/v1/profile/completion").set((0, helpers_js_1.bearer)(token));
        (0, vitest_1.expect)(partial.body.data.completionPercentage).toBe(90);
        (0, vitest_1.expect)(partial.body.data.missingSections).toEqual(["preferences"]);
        await (0, helpers_js_1.api)()
            .post("/api/v1/lifestyle/preferences")
            .set((0, helpers_js_1.bearer)(token))
            .send({
            preferences: [
                { preferenceKey: "smoking_habit", preferenceValue: "never", importanceLevel: "very_important", isNonNegotiable: true },
                { preferenceKey: "sleep_time", preferenceValue: "23:00" },
                { preferenceKey: "cleaning_frequency", preferenceValue: ["daily", "every_few_days"] },
            ],
        });
        const full = await (0, helpers_js_1.api)().get("/api/v1/profile/completion").set((0, helpers_js_1.bearer)(token));
        (0, vitest_1.expect)(full.body.data.completionPercentage).toBe(100);
        (0, vitest_1.expect)(full.body.data.missingSections).toEqual([]);
        const profile = await (0, helpers_js_1.api)().get("/api/v1/profile/me").set((0, helpers_js_1.bearer)(token));
        (0, vitest_1.expect)(profile.body.data.profile.profileCompletionPercentage).toBe(100);
    });
});
