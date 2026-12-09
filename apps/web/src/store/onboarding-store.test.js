import { beforeEach, describe, expect, it } from "vitest";
import { clearOnboardingDraft, useOnboardingStore } from "./onboarding-store";
describe("onboarding draft store", () => {
    beforeEach(() => clearOnboardingDraft());
    it("keeps a draft per user and resets when another user signs in", () => {
        const s = useOnboardingStore.getState();
        s.setOwner("user-a");
        s.saveAnswers("basic", { age: 30, occupation: "Analyst" });
        s.reachStep(3);
        useOnboardingStore.getState().setOwner("user-a");
        expect(useOnboardingStore.getState().answers.basic?.age).toBe(30);
        useOnboardingStore.getState().setOwner("user-b");
        expect(useOnboardingStore.getState()).toMatchObject({ ownerId: "user-b", answers: {}, furthestStep: 1 });
    });
    it("merges server answers underneath local edits (local wins)", () => {
        const s = useOnboardingStore.getState();
        s.setOwner("u");
        s.saveAnswers("basic", { occupation: "Local edit" });
        useOnboardingStore.getState().mergeAnswers({ basic: { occupation: "Server", age: 27 } });
        expect(useOnboardingStore.getState().answers.basic).toEqual({ occupation: "Local edit", age: 27 });
    });
    it("persists answers to localStorage but never tokens", () => {
        const s = useOnboardingStore.getState();
        s.setOwner("u");
        s.saveAnswers("routine", { sleepTime: "23:00" });
        const raw = localStorage.getItem("roomiematch-onboarding-draft") ?? "";
        expect(raw).toContain("23:00");
        expect(raw.toLowerCase()).not.toContain("token");
    });
    it("clearOnboardingDraft wipes memory and storage", () => {
        useOnboardingStore.getState().saveAnswers("routine", { sleepTime: "23:00" });
        clearOnboardingDraft();
        expect(useOnboardingStore.getState().answers).toEqual({});
        expect(localStorage.getItem("roomiematch-onboarding-draft")).toBeNull();
    });
});
