import { create } from "zustand";

import type { Session, User } from "@/schemas/api";

export type AuthStatus = "idle" | "loading" | "authenticated" | "anonymous" | "error";

interface AuthState {
  status: AuthStatus;
  user: User | null;
  /**
   * Short-lived access token, kept in memory only — never persisted to localStorage/sessionStorage.
   * The long-lived refresh token lives in an httpOnly cookie the browser manages.
   */
  accessToken: string | null;
  setSession: (session: Session) => void;
  setUser: (user: User) => void;
  setStatus: (status: AuthStatus) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  status: "idle",
  user: null,
  accessToken: null,
  setSession: (session) => set({ status: "authenticated", user: session.user, accessToken: session.accessToken }),
  setUser: (user) => set({ user }),
  setStatus: (status) => set({ status }),
  clear: () => set({ status: "anonymous", user: null, accessToken: null }),
}));
