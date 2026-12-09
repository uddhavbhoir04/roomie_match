import { create } from "zustand";
export const useAuthStore = create()((set) => ({
    status: "idle",
    user: null,
    accessToken: null,
    setSession: (session) => set({ status: "authenticated", user: session.user, accessToken: session.accessToken }),
    setUser: (user) => set({ user }),
    setStatus: (status) => set({ status }),
    clear: () => set({ status: "anonymous", user: null, accessToken: null }),
}));
