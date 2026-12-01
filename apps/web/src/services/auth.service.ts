import { apiRequest, refreshSession } from "@/lib/api/client";
import { logoutSchema, sessionSchema, userEnvelope, type Session, type User } from "@/schemas/api";
import { useAuthStore } from "@/store/auth-store";
import type { LoginRequest, RegisterRequest } from "@/types/api";

export async function register(payload: RegisterRequest): Promise<Session> {
  const { data } = await apiRequest("/v1/auth/register", { method: "POST", body: payload, auth: false, schema: sessionSchema });
  useAuthStore.getState().setSession(data);
  return data;
}

export async function login(payload: LoginRequest): Promise<Session> {
  const { data } = await apiRequest("/v1/auth/login", { method: "POST", body: payload, auth: false, schema: sessionSchema });
  useAuthStore.getState().setSession(data);
  return data;
}

export async function getMe(): Promise<User> {
  const { data } = await apiRequest("/v1/auth/me", { schema: userEnvelope });
  useAuthStore.getState().setUser(data.user);
  return data.user;
}

/**
 * Revokes the refresh session server-side and forgets the access token locally.
 * The access token itself cannot be revoked by the backend (it expires within 15 minutes),
 * so dropping it from memory is what ends its use in this browser.
 */
export async function logout(): Promise<void> {
  try {
    await apiRequest("/v1/auth/logout", { method: "POST", auth: false, schema: logoutSchema });
  } finally {
    useAuthStore.getState().clear();
  }
}

export { refreshSession };
