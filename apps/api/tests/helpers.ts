import request from "supertest";
import { expect } from "vitest";

import { createApp } from "../src/app.js";

export const app = createApp();
export const api = () => request(app);

let counter = 0;

/** Unique, fictional registration payload. */
export function newUserPayload(overrides: Record<string, unknown> = {}) {
  counter += 1;
  return {
    fullName: "Test User",
    email: `user${counter}.${process.pid}@example.com`,
    phone: `98${String(10_000_000 + counter).slice(-8)}`,
    password: "SecurePassword123",
    ...overrides,
  };
}

export async function registerUser(overrides: Record<string, unknown> = {}) {
  const payload = newUserPayload(overrides);
  const res = await api().post("/api/v1/auth/register").send(payload);
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return {
    payload,
    token: res.body.data.accessToken as string,
    user: res.body.data.user as { id: string; email: string },
    refreshCookie: getRefreshCookie(res.headers["set-cookie"]),
  };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Extracts "rm_refresh=<value>" from Set-Cookie headers. */
export function getRefreshCookie(setCookie: string | string[] | undefined): string {
  const list = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : [];
  const cookie = list.find((c) => c.startsWith("rm_refresh="));
  if (!cookie) throw new Error("rm_refresh cookie not set");
  return cookie.split(";")[0]!;
}

const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

export const validProfile = () => ({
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

/** Example request from the Phase 2A specification. */
export const validLifestyle = () => ({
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

/** Asserts no response anywhere leaks the password or its hash. */
export function expectNoSecrets(body: unknown) {
  const json = JSON.stringify(body);
  expect(json).not.toMatch(/password/i);
  expect(json).not.toMatch(/\$2[aby]\$/);
}

/* ------------------------------------------------------------------ */
/* Phase 3: fully onboarded users                                      */
/* ------------------------------------------------------------------ */

type Pref = { preferenceKey: string; preferenceValue: unknown; importanceLevel?: string; isNonNegotiable?: boolean };

/** Three flexible, non-binding preferences (completion needs at least three). */
export const relaxedPreferences = (): Pref[] => [
  { preferenceKey: "temperature_preference", preferenceValue: ["cool", "moderate", "warm", "no_preference"], importanceLevel: "flexible" },
  { preferenceKey: "roommate_gender", preferenceValue: "any", importanceLevel: "flexible" },
  { preferenceKey: "roommate_age_range", preferenceValue: { min: 18, max: 99 }, importanceLevel: "flexible" },
];

export interface OnboardedUser {
  token: string;
  publicId: string;
  id: number;
  email: string;
  phone: string;
}

/**
 * Registers a user and completes profile, lifestyle and preferences (100%).
 * `preferences` are added on top of the relaxed defaults (same key replaces the default).
 */
export async function onboardedUser(
  o: {
    profile?: Record<string, unknown>;
    lifestyle?: Record<string, unknown>;
    preferences?: Pref[];
    fullName?: string;
  } = {},
): Promise<OnboardedUser> {
  const { token, user, payload } = await registerUser(o.fullName ? { fullName: o.fullName } : {});
  const auth = bearer(token);

  const profile = await api().post("/api/v1/profile").set(auth).send({ ...validProfile(), ...o.profile });
  expect(profile.status, JSON.stringify(profile.body)).toBeLessThan(300);
  const lifestyle = await api().post("/api/v1/lifestyle").set(auth).send({ ...validLifestyle(), hobbies: ["reading", "cooking"], ...o.lifestyle });
  expect(lifestyle.status, JSON.stringify(lifestyle.body)).toBeLessThan(300);

  const byKey = new Map(relaxedPreferences().map((p) => [p.preferenceKey, p]));
  for (const p of o.preferences ?? []) byKey.set(p.preferenceKey, p);
  const prefs = await api().post("/api/v1/lifestyle/preferences").set(auth).send({ preferences: [...byKey.values()] });
  expect(prefs.status, JSON.stringify(prefs.body)).toBe(200);

  const completion = await api().get("/api/v1/profile/completion").set(auth);
  expect(completion.body.data.completionPercentage).toBe(100);

  const { User } = await import("../src/models/index.js");
  const row = await User.findOne({ where: { publicId: user.id }, attributes: ["id"] });
  return { token, publicId: user.id, id: Number(row!.id), email: payload.email, phone: payload.phone };
}

export const discover = (u: OnboardedUser, query = "") => api().get(`/api/v1/discovery${query}`).set(bearer(u.token));

export const act = (u: OnboardedUser, target: OnboardedUser | string, action: "LIKE" | "PASS") =>
  api()
    .post("/api/v1/discovery/action")
    .set(bearer(u.token))
    .send({ targetUserId: typeof target === "string" ? target : target.publicId, action });

export const discoveredIds = (res: { body: { data: { profiles: Array<{ userId: string }> } } }) =>
  res.body.data.profiles.map((p) => p.userId);
