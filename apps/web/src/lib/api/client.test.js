import { afterEach, describe, expect, it } from "vitest";
import { userEnvelope } from "@/schemas/api";
import { useAuthStore } from "@/store/auth-store";
import { API, fail, fakeUser, http, HttpResponse, ok, server, session } from "@/test/server";
import { __resetRefreshForTests, apiRequest, refreshSession } from "./client";
import { ApiError, errorMessage } from "./errors";
afterEach(() => {
    __resetRefreshForTests();
    useAuthStore.setState({ status: "idle", user: null, accessToken: null });
});
describe("apiRequest", () => {
    it("unwraps the success envelope and validates data", async () => {
        server.use(http.get(`${API}/v1/auth/me`, () => ok({ user: fakeUser }, "Fetched")));
        const result = await apiRequest("/v1/auth/me", { schema: userEnvelope });
        expect(result).toEqual({ data: { user: fakeUser }, message: "Fetched" });
    });
    it("sends the in-memory access token as a Bearer header and includes credentials", async () => {
        useAuthStore.setState({ accessToken: "abc", status: "authenticated", user: fakeUser });
        let auth = null;
        server.use(http.get(`${API}/v1/auth/me`, ({ request }) => {
            auth = request.headers.get("authorization");
            return ok({ user: fakeUser });
        }));
        await apiRequest("/v1/auth/me");
        expect(auth).toBe("Bearer abc");
    });
    it("turns error envelopes into ApiError with field errors", async () => {
        server.use(http.post(`${API}/v1/auth/register`, () => fail(409, "EMAIL_TAKEN", "An account with this email already exists", [{ field: "email", message: "Email is already registered" }])));
        const error = await apiRequest("/v1/auth/register", { method: "POST", body: {}, auth: false }).catch((e) => e);
        expect(error).toBeInstanceOf(ApiError);
        expect(error).toMatchObject({ status: 409, code: "EMAIL_TAKEN", requestId: "req-test" });
        expect(error.fieldErrors).toEqual({ email: "Email is already registered" });
    });
    it("maps network failures to NETWORK_ERROR with a friendly message", async () => {
        server.use(http.get(`${API}/v1/profile/me`, () => HttpResponse.error()));
        const error = await apiRequest("/v1/profile/me").catch((e) => e);
        expect(error.code).toBe("NETWORK_ERROR");
        expect(errorMessage(error)).toMatch(/couldn't reach RoomieMatch/);
    });
    it("maps non-JSON proxy errors (backend down) to SERVICE_UNAVAILABLE", async () => {
        server.use(http.get(`${API}/v1/profile/me`, () => new HttpResponse("Bad gateway", { status: 502 })));
        const error = await apiRequest("/v1/profile/me").catch((e) => e);
        expect(error.code).toBe("SERVICE_UNAVAILABLE");
    });
    it("rejects responses that don't match the contract", async () => {
        server.use(http.get(`${API}/v1/auth/me`, () => ok({ user: { id: 1 } })));
        const error = await apiRequest("/v1/auth/me", { schema: userEnvelope }).catch((e) => e);
        expect(error.code).toBe("CONTRACT_ERROR");
    });
    it("on AUTH_TOKEN_EXPIRED refreshes once and retries with the new token", async () => {
        useAuthStore.setState({ accessToken: "expired", status: "authenticated", user: fakeUser });
        const seen = [];
        server.use(http.get(`${API}/v1/profile/me`, ({ request }) => {
            const token = request.headers.get("authorization");
            seen.push(token ?? "none");
            return token === "Bearer fresh" ? ok({ ok: true }) : fail(401, "AUTH_TOKEN_EXPIRED", "Access token has expired");
        }), http.post(`${API}/v1/auth/refresh`, () => ok(session("fresh"))));
        const result = await apiRequest("/v1/profile/me");
        expect(result.data).toEqual({ ok: true });
        expect(seen).toEqual(["Bearer expired", "Bearer fresh"]);
        expect(useAuthStore.getState().accessToken).toBe("fresh");
    });
    it("shares one refresh between concurrent expired requests (rotation-safe)", async () => {
        useAuthStore.setState({ accessToken: "expired", status: "authenticated", user: fakeUser });
        let refreshCalls = 0;
        server.use(http.get(`${API}/v1/:thing`, ({ request }) => request.headers.get("authorization") === "Bearer fresh" ? ok({}) : fail(401, "AUTH_TOKEN_EXPIRED", "expired")), http.post(`${API}/v1/auth/refresh`, async () => {
            refreshCalls++;
            await new Promise((r) => setTimeout(r, 20));
            return ok(session("fresh"));
        }));
        await Promise.all([apiRequest("/v1/a"), apiRequest("/v1/b"), apiRequest("/v1/c")]);
        expect(refreshCalls).toBe(1);
    });
    it("clears the session when refresh fails", async () => {
        useAuthStore.setState({ accessToken: "expired", status: "authenticated", user: fakeUser });
        server.use(http.get(`${API}/v1/profile/me`, () => fail(401, "AUTH_TOKEN_EXPIRED", "expired")), http.post(`${API}/v1/auth/refresh`, () => fail(401, "REFRESH_TOKEN_INVALID", "Session has expired")));
        await expect(apiRequest("/v1/profile/me")).rejects.toMatchObject({ code: "AUTH_TOKEN_EXPIRED" });
        expect(useAuthStore.getState()).toMatchObject({ status: "anonymous", accessToken: null, user: null });
    });
    it("clears the session on AUTH_TOKEN_INVALID", async () => {
        useAuthStore.setState({ accessToken: "bad", status: "authenticated", user: fakeUser });
        server.use(http.get(`${API}/v1/profile/me`, () => fail(401, "AUTH_TOKEN_INVALID", "invalid")));
        await expect(apiRequest("/v1/profile/me")).rejects.toBeInstanceOf(ApiError);
        expect(useAuthStore.getState().status).toBe("anonymous");
    });
});
describe("refreshSession", () => {
    it("resolves null (not an error) when there is no session", async () => {
        server.use(http.post(`${API}/v1/auth/refresh`, () => fail(401, "REFRESH_TOKEN_INVALID", "No active session")));
        await expect(refreshSession()).resolves.toBeNull();
        expect(useAuthStore.getState().status).toBe("anonymous");
    });
    it("rejects on network errors so the UI can offer a retry", async () => {
        server.use(http.post(`${API}/v1/auth/refresh`, () => HttpResponse.error()));
        await expect(refreshSession()).rejects.toMatchObject({ code: "NETWORK_ERROR" });
    });
});
