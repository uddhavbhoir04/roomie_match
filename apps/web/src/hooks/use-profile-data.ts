"use client";

import { useCallback, useEffect, useState } from "react";

import { errorMessage } from "@/lib/api/errors";
import type { Completion, Lifestyle, Preference, Profile } from "@/schemas/api";
import { getMyLifestyle, getPreferences } from "@/services/lifestyle.service";
import { getCompletion, getMyProfile } from "@/services/profile.service";

export interface ProfileData {
  profile: Profile;
  lifestyle: Lifestyle | null;
  preferences: Preference[];
  completion: Completion;
}

type State =
  | { status: "loading"; data: null; error: null }
  | { status: "ready"; data: ProfileData; error: null }
  | { status: "error"; data: null; error: string };

/** Loads everything the profile screens need in parallel. */
export function useProfileData() {
  const [state, setState] = useState<State>({ status: "loading", data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getMyProfile(), getMyLifestyle(), getPreferences(), getCompletion()])
      .then(([profile, lifestyle, preferences, completion]) => {
        if (!cancelled) setState({ status: "ready", data: { profile, lifestyle, preferences, completion }, error: null });
      })
      .catch((error: unknown) => {
        if (!cancelled) setState({ status: "error", data: null, error: errorMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const reload = useCallback(() => {
    setState({ status: "loading", data: null, error: null });
    setAttempt((n) => n + 1);
  }, []);

  /** Re-fetch silently (keeps current data on screen). */
  const refresh = useCallback(() => setAttempt((n) => n + 1), []);

  return { ...state, reload, refresh };
}
