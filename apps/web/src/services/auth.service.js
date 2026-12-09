import { apiRequest, refreshSession } from "@/lib/api/client";
import { logoutSchema, sessionSchema, userEnvelope } from "@/schemas/api";
import {
  emailVerificationStatusSchema,
  sendVerificationEmailSchema,
  verifyEmailResponseSchema,
} from "@/schemas/trust";
import { useAuthStore } from "@/store/auth-store";
export async function register(payload) {
    const { data } = await apiRequest("/v1/auth/register", { method: "POST", body: payload, auth: false, schema: sessionSchema });
    useAuthStore.getState().setSession(data);
    return data;
}
export async function login(payload) {
    const { data } = await apiRequest("/v1/auth/login", { method: "POST", body: payload, auth: false, schema: sessionSchema });
    useAuthStore.getState().setSession(data);
    return data;
}
export async function getMe() {
    const { data } = await apiRequest("/v1/auth/me", { schema: userEnvelope });
    useAuthStore.getState().setUser(data.user);
    return data.user;
}
/**
 * Revokes the refresh session server-side and forgets the access token locally.
 * The access token itself cannot be revoked by the backend (it expires within 15 minutes),
 * so dropping it from memory is what ends its use in this browser.
 */
export async function logout() {
    try {
        await apiRequest("/v1/auth/logout", { method: "POST", auth: false, schema: logoutSchema });
    }
    finally {
        useAuthStore.getState().clear();
    }
}
export async function getEmailVerificationStatus(signal) {
    const { data } = await apiRequest("/v1/auth/email-verification-status", {
        schema: emailVerificationStatusSchema,
        signal,
    });
    return data;
}
export async function sendVerificationEmail() {
    const { data } = await apiRequest("/v1/auth/send-verification-email", {
        method: "POST",
        schema: sendVerificationEmailSchema,
    });
    return data;
}
export async function verifyEmailToken(token) {
    const { data } = await apiRequest("/v1/auth/verify-email", {
        method: "POST",
        body: { token },
        auth: false,
        schema: verifyEmailResponseSchema,
    });
    return data;
}
export { refreshSession };
