import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type {
  BasicInfoValues,
  BoundariesValues,
  HabitsValues,
  InterestsValues,
  LocationBudgetValues,
  RoutineValues,
} from "@/schemas/onboarding";

/** Answers per step. Partial: values may come from the server before a step is completed. */
export interface OnboardingAnswers {
  basic?: Partial<BasicInfoValues>;
  location?: Partial<LocationBudgetValues>;
  routine?: Partial<RoutineValues>;
  habits?: Partial<HabitsValues>;
  interests?: Partial<InterestsValues>;
  boundaries?: BoundariesValues;
}

interface OnboardingState {
  /** Public id of the user this draft belongs to; a different user never sees it. */
  ownerId: string | null;
  answers: OnboardingAnswers;
  /** Highest step the user has reached (1–7), used to resume. */
  furthestStep: number;
  setOwner: (ownerId: string) => void;
  saveAnswers: <K extends keyof OnboardingAnswers>(key: K, value: NonNullable<OnboardingAnswers[K]>) => void;
  mergeAnswers: (answers: OnboardingAnswers) => void;
  reachStep: (step: number) => void;
  reset: () => void;
}

const initial = { ownerId: null, answers: {}, furthestStep: 1 };

/**
 * Onboarding draft, persisted to localStorage so answers survive Back, refreshes and resumed sessions.
 * Contains questionnaire answers only — never tokens. Cleared on finish and on logout.
 */
export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set, get) => ({
      ...initial,
      setOwner: (ownerId) => {
        if (get().ownerId !== ownerId) set({ ...initial, ownerId });
      },
      saveAnswers: (key, value) => set((s) => ({ answers: { ...s.answers, [key]: value } })),
      // Local draft wins over server data for the same step (it holds the user's latest unsaved edits).
      mergeAnswers: (answers) =>
        set((s) => {
          const merged: OnboardingAnswers = { ...s.answers };
          for (const key of Object.keys(answers) as (keyof OnboardingAnswers)[]) {
            merged[key] = { ...(answers[key] ?? {}), ...(s.answers[key] ?? {}) } as never;
          }
          return { answers: merged };
        }),
      reachStep: (step) => set((s) => ({ furthestStep: Math.max(s.furthestStep, step) })),
      reset: () => set({ ...initial }),
    }),
    {
      name: "roomiematch-onboarding-draft",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Hydrate explicitly on the client to avoid server/client markup mismatches.
      skipHydration: true,
    },
  ),
);

export function clearOnboardingDraft() {
  useOnboardingStore.getState().reset();
  try {
    localStorage.removeItem("roomiematch-onboarding-draft");
  } catch {
    /* storage unavailable */
  }
}
