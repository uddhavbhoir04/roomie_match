"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.discoveredIds = exports.act = exports.discover = exports.relaxedPreferences = exports.validLifestyle = exports.validProfile = exports.bearer = exports.api = exports.app = void 0;
exports.newUserPayload = newUserPayload;
exports.registerUser = registerUser;
exports.getRefreshCookie = getRefreshCookie;
exports.expectNoSecrets = expectNoSecrets;
exports.onboardedUser = onboardedUser;
const supertest_1 = __importDefault(require("supertest"));
const vitest_1 = require("vitest");
const app_js_1 = require("../src/app.js");
exports.app = (0, app_js_1.createApp)();
const api = () => (0, supertest_1.default)(exports.app);
exports.api = api;
let counter = 0;
/** Unique, fictional registration payload. */
function newUserPayload(overrides = {}) {
    counter += 1;
    return {
        fullName: "Test User",
        email: `user${counter}.${process.pid}@example.com`,
        phone: `98${String(10_000_000 + counter).slice(-8)}`,
        password: "SecurePassword123",
        ...overrides,
    };
}
async function registerUser(overrides = {}) {
    const payload = newUserPayload(overrides);
    const res = await (0, exports.api)().post("/api/v1/auth/register").send(payload);
    (0, vitest_1.expect)(res.status, JSON.stringify(res.body)).toBe(201);
    return {
        payload,
        token: res.body.data.accessToken,
        user: res.body.data.user,
        refreshCookie: getRefreshCookie(res.headers["set-cookie"]),
    };
}
const bearer = (token) => ({ Authorization: `Bearer ${token}` });
exports.bearer = bearer;
/** Extracts "rm_refresh=<value>" from Set-Cookie headers. */
function getRefreshCookie(setCookie) {
    const list = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : [];
    const cookie = list.find((c) => c.startsWith("rm_refresh="));
    if (!cookie)
        throw new Error("rm_refresh cookie not set");
    return cookie.split(";")[0];
}
const inDays = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const validProfile = () => ({
    age: 27,
    gender: "male",
    occupation: "Software Engineer",
    companyName: "Example Corp",
    bio: "Quiet weekdays, cooks on weekends.",
    foodPreference: "vegetarian",
    roomRequirement: "looking_for_room",
    moveInDate: inDays(30),
    budgetMin: 15000,
    budgetMax: 20000,
    city: "mumbai",
    preferredLocalities: ["powai", "andheri"],
});
exports.validProfile = validProfile;
/** Example request from the Phase 2A specification. */
const validLifestyle = () => ({
    sleepTime: "23:00",
    wakeUpTime: "07:00",
    cleaningFrequency: "daily",
    smokingHabit: "never",
    drinkingHabit: "occasionally",
    workMode: "hybrid",
    guestFrequency: "occasionally",
    partyFrequency: "rarely",
    noisePreference: "quiet",
    petPreference: "love_pets",
    privacyPreference: "balanced",
});
exports.validLifestyle = validLifestyle;
/** Asserts no response anywhere leaks the password or its hash. */
function expectNoSecrets(body) {
    const json = JSON.stringify(body);
    (0, vitest_1.expect)(json).not.toMatch(/password/i);
    (0, vitest_1.expect)(json).not.toMatch(/\$2[aby]\$/);
}
/** Three flexible, non-binding preferences (completion needs at least three). */
const relaxedPreferences = () => [
    { preferenceKey: "temperature_preference", preferenceValue: ["cool", "moderate", "warm", "no_preference"], importanceLevel: "flexible" },
    { preferenceKey: "roommate_gender", preferenceValue: "any", importanceLevel: "flexible" },
    { preferenceKey: "roommate_age_range", preferenceValue: { min: 18, max: 99 }, importanceLevel: "flexible" },
];
exports.relaxedPreferences = relaxedPreferences;
/**
 * Registers a user and completes profile, lifestyle and preferences (100%).
 * `preferences` are added on top of the relaxed defaults (same key replaces the default).
 */
async function onboardedUser(o = {}) {
    const { token, user, payload } = await registerUser(o.fullName ? { fullName: o.fullName } : {});
    const auth = (0, exports.bearer)(token);
    const profile = await (0, exports.api)().post("/api/v1/profile").set(auth).send({ ...(0, exports.validProfile)(), ...o.profile });
    (0, vitest_1.expect)(profile.status, JSON.stringify(profile.body)).toBeLessThan(300);
    const lifestyle = await (0, exports.api)().post("/api/v1/lifestyle").set(auth).send({ ...(0, exports.validLifestyle)(), hobbies: ["reading", "cooking"], ...o.lifestyle });
    (0, vitest_1.expect)(lifestyle.status, JSON.stringify(lifestyle.body)).toBeLessThan(300);
    const byKey = new Map((0, exports.relaxedPreferences)().map((p) => [p.preferenceKey, p]));
    for (const p of o.preferences ?? [])
        byKey.set(p.preferenceKey, p);
    const prefs = await (0, exports.api)().post("/api/v1/lifestyle/preferences").set(auth).send({ preferences: [...byKey.values()] });
    (0, vitest_1.expect)(prefs.status, JSON.stringify(prefs.body)).toBe(200);
    const completion = await (0, exports.api)().get("/api/v1/profile/completion").set(auth);
    (0, vitest_1.expect)(completion.body.data.completionPercentage).toBe(100);
    const { User } = await import("../src/models/index.js");
    const row = await User.findOne({ where: { publicId: user.id }, attributes: ["id"] });
    return { token, publicId: user.id, id: Number(row.id), email: payload.email, phone: payload.phone };
}
const discover = (u, query = "") => (0, exports.api)().get(`/api/v1/discovery${query}`).set((0, exports.bearer)(u.token));
exports.discover = discover;
const act = (u, target, action) => (0, exports.api)()
    .post("/api/v1/discovery/action")
    .set((0, exports.bearer)(u.token))
    .send({ targetUserId: typeof target === "string" ? target : target.publicId, action });
exports.act = act;
const discoveredIds = (res) => res.body.data.profiles.map((p) => p.userId);
exports.discoveredIds = discoveredIds;
