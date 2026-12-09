import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
const initial = { ownerId: null, answers: {}, furthestStep: 1 };
/**
 * Onboarding draft, persisted to localStorage so answers survive Back, refreshes and resumed sessions.
 * Contains questionnaire answers only — never tokens. Cleared on finish and on logout.
 */
export const useOnboardingStore = create()(persist((set, get) => ({
    ...initial,
    setOwner: (ownerId) => {
        if (get().ownerId !== ownerId)
            set({ ...initial, ownerId });
    },
    saveAnswers: (key, value) => set((s) => ({ answers: { ...s.answers, [key]: value } })),
    // Local draft wins over server data for the same step (it holds the user's latest unsaved edits).
    mergeAnswers: (answers) => set((s) => {
        const merged = { ...s.answers };
        for (const key of Object.keys(answers)) {
            merged[key] = { ...(answers[key] ?? {}), ...(s.answers[key] ?? {}) };
        }
        return { answers: merged };
    }),
    reachStep: (step) => set((s) => ({ furthestStep: Math.max(s.furthestStep, step) })),
    reset: () => set({ ...initial }),
}), {
    name: "roomiematch-onboarding-draft",
    version: 1,
    storage: createJSONStorage(() => localStorage),
    // Hydrate explicitly on the client to avoid server/client markup mismatches.
    skipHydration: true,
}));
export function clearOnboardingDraft() {
    useOnboardingStore.getState().reset();
    try {
        localStorage.removeItem("roomiematch-onboarding-draft");
    }
    catch {
        /* storage unavailable */
    }
}
