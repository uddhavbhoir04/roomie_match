"use strict";
const { describe, expect, it } = require("vitest");
const { CATEGORY_WEIGHTS } = require("../src/modules/matching/matching.config.js");
const {
  budgetCompatibility,
  locationCompatibility,
  moveInCompatibility,
  scoreCompatibility,
} = require("../src/modules/matching/scoring.js");

let nextId = 1000;
function makeSubject(overrides = {}) {
  const id = nextId++;
  return {
    userId: id,
    publicId: `00000000-0000-4000-8000-${String(id).padStart(12, "0")}`,
    fullName: "Test User",
    createdAt: new Date(),
    profile: {
      profileImage: null,
      age: 26,
      gender: "female",
      occupation: "Engineer",
      companyName: null,
      bio: null,
      foodPreference: "vegetarian",
      roomRequirement: "looking_for_room",
      moveInDate: "2027-01-10",
      budgetMin: 12000,
      budgetMax: 18000,
      completion: 100,
      ...overrides.profile,
    },
    city: overrides.city === undefined ? "mumbai" : overrides.city,
    localities: overrides.localities ?? ["powai", "andheri"],
    coordinates: overrides.coordinates === undefined ? null : overrides.coordinates,
    lifestyle:
      overrides.lifestyle === null
        ? null
        : {
            sleepTime: "23:00",
            wakeUpTime: "07:00",
            cleaningFrequency: "daily",
            smokingHabit: "never",
            drinkingHabit: "never",
            workMode: "hybrid",
            guestFrequency: "rarely",
            partyFrequency: "never",
            noisePreference: "quiet",
            petPreference: "ok_with_pets",
            privacyPreference: "balanced",
            temperaturePreference: "moderate",
            hobbies: ["reading", "yoga"],
            ...overrides.lifestyle,
          },
    preferences: overrides.preferences ?? {},
  };
}

describe("Phase 7A Advanced Compatibility Engine", () => {
  it("configures Phase 7A category weights summing to exactly 100%", () => {
    const total = Object.values(CATEGORY_WEIGHTS).reduce((sum, w) => sum + w, 0);
    expect(total).toBe(100);
    expect(CATEGORY_WEIGHTS).toMatchObject({
      sleep: 15,
      cleaning: 12,
      budget: 15,
      location: 12,
      smokingDrinking: 12,
      guestsParties: 8,
      workRoutine: 8,
      moveIn: 7,
      food: 4,
      pets: 3,
      privacy: 3,
      hobbies: 1,
    });
  });

  it("evaluates mutual directional preferences in both directions", () => {
    const a = makeSubject({
      lifestyle: { smokingHabit: "never", cleaningFrequency: "daily" },
      preferences: {
        smoking_habit: { value: "never", importance: "very_important", nonNegotiable: true },
      },
    });
    const b = makeSubject({
      lifestyle: { smokingHabit: "never", cleaningFrequency: "daily" },
      preferences: {
        cleaning_frequency: { value: "daily", importance: "important", nonNegotiable: false },
      },
    });

    const resAB = scoreCompatibility(a, b);
    const resBA = scoreCompatibility(b, a);

    expect(resAB.isEligible).toBe(true);
    expect(resAB.hardConflicts).toEqual([]);
    expect(resAB.compatibilityScore).toBe(resBA.compatibilityScore);
    expect(resAB.compatibilityScore).toBeGreaterThanOrEqual(90);
    expect(resAB.explanation.length).toBeGreaterThan(0);
  });

  it("marks non-negotiable conflicts as ineligible regardless of other high scores", () => {
    const a = makeSubject({
      preferences: {
        smoking_habit: { value: "never", importance: "very_important", nonNegotiable: true },
      },
    });
    const b = makeSubject({
      lifestyle: { smokingHabit: "regularly" },
    });

    const res = scoreCompatibility(a, b);
    expect(res.isEligible).toBe(false);
    expect(res.hardConflicts).toContain("non_negotiable:smoking_habit");
  });

  it("handles missing lifestyle, location, and move-in data explicitly as unknown", () => {
    const a = makeSubject();
    const b = makeSubject({
      city: null,
      localities: [],
      profile: { moveInDate: null },
      lifestyle: null,
    });

    const res = scoreCompatibility(a, b);
    expect(res.locationCompatibility.status).toBe("UNKNOWN");
    expect(res.locationCompatibility.score).toBeNull();
    expect(res.moveInCompatibility.status).toBe("UNKNOWN");
    expect(res.moveInCompatibility.score).toBeNull();
    expect(res.missingCategories).toContain("sleep");
    expect(res.missingCategories).toContain("location");
    expect(res.missingCategories).toContain("moveIn");
  });

  it("computes budget overlap and flags non-comparable room requirements", () => {
    const a = makeSubject({ profile: { budgetMin: 10000, budgetMax: 15000, roomRequirement: "looking_for_room" } });
    const b = makeSubject({ profile: { budgetMin: 12000, budgetMax: 18000, roomRequirement: "have_room" } });

    const overlap = budgetCompatibility(a, b);
    expect(overlap.comparable).toBe(true);
    expect(overlap.overlapMin).toBe(12000);
    expect(overlap.overlapMax).toBe(15000);
    expect(overlap.overlapAmount).toBe(3000);
    expect(overlap.score).toBe(60);

    const entireFlat = makeSubject({
      profile: { budgetMin: 12000, budgetMax: 18000, roomRequirement: "entire_flat" },
    });
    const nonComparable = budgetCompatibility(a, entireFlat);
    expect(nonComparable.comparable).toBe(false);
    expect(nonComparable.score).toBeLessThan(overlap.score);
  });

  it("evaluates location compatibility with exact localities and optional coordinates", () => {
    const powai = makeSubject({
      city: "mumbai",
      localities: ["powai"],
      coordinates: { latitude: 19.1197, longitude: 72.9051 },
    });
    const powaiExact = makeSubject({ city: "mumbai", localities: ["powai", "andheri"] });
    const andheriNearby = makeSubject({
      city: "mumbai",
      localities: ["andheri"],
      coordinates: { latitude: 19.1364, longitude: 72.8296 },
    });
    const pune = makeSubject({ city: "pune", localities: ["kothrud"] });

    expect(locationCompatibility(powai, powaiExact)).toMatchObject({
      score: 100,
      status: "EXACT",
      sharedLocalities: ["powai"],
    });

    const nearby = locationCompatibility(powai, andheriNearby);
    expect(nearby.status).toBe("NEARBY");
    expect(nearby.distanceKm).toBeGreaterThan(0);
    expect(nearby.score).toBeGreaterThan(45);

    expect(locationCompatibility(powai, pune)).toMatchObject({
      score: 0,
      status: "DIFFERENT_CITY",
    });
  });

  it("evaluates move-in compatibility using configurable date tolerances", () => {
    const a = makeSubject({ profile: { moveInDate: "2027-01-10" } });
    const aligned = makeSubject({ profile: { moveInDate: "2027-01-14" } });
    const close = makeSubject({ profile: { moveInDate: "2027-01-30" } });
    const far = makeSubject({ profile: { moveInDate: "2027-05-01" } });

    expect(moveInCompatibility(a, aligned)).toMatchObject({ score: 100, status: "ALIGNED", daysApart: 4 });
    expect(moveInCompatibility(a, close)).toMatchObject({ score: 75, status: "CLOSE", daysApart: 20 });
    expect(moveInCompatibility(a, far).status).toBe("FAR");
    expect(moveInCompatibility(a, far).score).toBe(25);
  });
});
