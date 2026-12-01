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
