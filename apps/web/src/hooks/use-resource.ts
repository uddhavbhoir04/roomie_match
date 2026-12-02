"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type ResourceState<T> =
  | { status: "loading"; data: null; error: null }
  | { status: "ready"; data: T; error: null }
  | { status: "error"; data: null; error: unknown };

/**
 * Loads one resource for a key (e.g. a match id) and aborts stale requests.
 * Same fetch-in-effect approach as useProfileData; no extra data-fetching library.
 */
export function useResource<T>(key: string | null, load: (signal: AbortSignal) => Promise<T>) {
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  const [state, setState] = useState<ResourceState<T>>({ status: "loading", data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (key === null) return;
    const controller = new AbortController();
    loadRef.current(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ status: "ready", data, error: null });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setState({ status: "error", data: null, error });
      });
    return () => controller.abort();
  }, [key, attempt]);

  const reload = useCallback(() => {
    setState({ status: "loading", data: null, error: null });
    setAttempt((n) => n + 1);
  }, []);

  /** Replace the loaded data locally (e.g. after a mutation the server confirmed). */
  const setData = useCallback((update: (prev: T) => T) => {
    setState((s) => (s.status === "ready" ? { ...s, data: update(s.data) } : s));
  }, []);

  return { ...state, reload, setData };
}
