import { describe, expect, it } from "vitest";
import { answersFromServer, buildPreferenceDrafts, draftsToPayload, lifestyleCreatePayload } from "./onboarding";
const emptyProfile = {
    userId: "u1",
    fullName: "A",
    email: "a@example.com",
    phone: null,
    profileImage: null,
    age: null,
    gender: null,
    occupation: null,
    companyName: null,
    bio: null,
    foodPreference: null,
    roomRequirement: null,
    moveInDate: null,
    budgetMin: null,
    budgetMax: null,
    currency: "INR",
    city: null,
    preferredLocalities: [],
    latitude: null,
    longitude: null,
    profileCompletionPercentage: 0,
    updatedAt: null,
};
const lifestyle = {
    sleepTime: "23:00",
    wakeUpTime: "07:00",
    cleaningFrequency: "daily",
    smokingHabit: "never",
    drinkingHabit: "socially",
    workMode: "hybrid",
    guestFrequency: "occasionally",
    partyFrequency: "rarely",
    noisePreference: "quiet",
    petPreference: "love_pets",
    privacyPreference: "balanced",
    temperaturePreference: null,
    hobbies: ["music"],
    updatedAt: null,
};
describe("answersFromServer", () => {
    it("omits missing server values so form defaults (e.g. city = mumbai) survive", () => {
        const answers = answersFromServer(emptyProfile, null, []);
        expect(answers.location).not.toHaveProperty("city");
        expect(answers.basic).not.toHaveProperty("age");
        expect({ city: "mumbai", ...answers.location }.city).toBe("mumbai");
        expect(answers.routine).toBeUndefined();
    });
    it("maps a saved lifestyle into steps 3–5", () => {
        const answers = answersFromServer({ ...emptyProfile, age: 26 }, lifestyle, []);
        expect(answers.routine).toEqual({ sleepTime: "23:00", wakeUpTime: "07:00", workMode: "hybrid", noisePreference: "quiet" });
        expect(answers.interests?.hobbies).toEqual(["music"]);
    });
});
describe("lifestyleCreatePayload", () => {
    it("returns null until steps 3–5 are all answered", () => {
        expect(lifestyleCreatePayload({ routine: { sleepTime: "23:00" } })).toBeNull();
    });
    it("builds the POST /lifestyle body", () => {
        const a = answersFromServer(emptyProfile, lifestyle, []);
        expect(lifestyleCreatePayload(a)).toMatchObject({ sleepTime: "23:00", smokingHabit: "never", hobbies: ["music"], temperaturePreference: null });
    });
});
describe("preference drafts", () => {
    it("suggests sleep, cleaning and smoking for new users, prefilled from their own answers", () => {
        const answers = answersFromServer({ ...emptyProfile, age: 26 }, lifestyle, []);
        const drafts = buildPreferenceDrafts(answers, [], 26);
        const enabled = drafts.filter((d) => d.enabled).map((d) => d.key);
        expect(enabled).toEqual(["sleep_time", "cleaning_frequency", "smoking_habit"]);
        expect(drafts.find((d) => d.key === "sleep_time")?.value).toBe("23:00");
        expect(drafts.find((d) => d.key === "roommate_age_range")?.value).toEqual({ min: 22, max: 32 });
    });
    it("uses saved preferences when present and wraps single choice values as lists", () => {
        const saved = [
            { preferenceKey: "smoking_habit", preferenceValue: "never", importanceLevel: "very_important", isNonNegotiable: true, updatedAt: null },
        ];
        const drafts = buildPreferenceDrafts({}, saved);
        const smoking = drafts.find((d) => d.key === "smoking_habit");
        expect(smoking).toMatchObject({ enabled: true, value: ["never"], importanceLevel: "very_important", isNonNegotiable: true });
        expect(drafts.filter((d) => d.enabled)).toHaveLength(1);
    });
    it("sends only enabled preferences; single-item lists become plain values", () => {
        const payload = draftsToPayload([
            { key: "smoking_habit", enabled: true, value: ["never"], importanceLevel: "very_important", isNonNegotiable: true },
            { key: "food_preference", enabled: true, value: ["vegan", "vegetarian"], importanceLevel: "important", isNonNegotiable: false },
            { key: "parties", enabled: false, value: [], importanceLevel: "flexible", isNonNegotiable: false },
            { key: "roommate_age_range", enabled: true, value: { min: 22, max: 30 }, importanceLevel: "flexible", isNonNegotiable: false },
        ]);
        expect(payload).toEqual([
            { preferenceKey: "smoking_habit", preferenceValue: "never", importanceLevel: "very_important", isNonNegotiable: true },
            { preferenceKey: "food_preference", preferenceValue: ["vegan", "vegetarian"], importanceLevel: "important", isNonNegotiable: false },
            { preferenceKey: "roommate_age_range", preferenceValue: { min: 22, max: 30 }, importanceLevel: "flexible", isNonNegotiable: false },
        ]);
    });
});
