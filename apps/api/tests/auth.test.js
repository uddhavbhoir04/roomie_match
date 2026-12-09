"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const vitest_1 = require("vitest");
const index_js_1 = require("../src/models/index.js");
const jwt_js_1 = require("../src/utils/jwt.js");
const helpers_js_1 = require("./helpers.js");
const SECRET = process.env.JWT_ACCESS_SECRET;
(0, vitest_1.describe)("POST /api/v1/auth/register", () => {
    (0, vitest_1.it)("creates an account, returns a token and safe user, and sets an httpOnly refresh cookie", async () => {
        const payload = (0, helpers_js_1.newUserPayload)({ email: "Rahul.Sharma@Example.com", phone: "9876543210" });
        const res = await (0, helpers_js_1.api)().post("/api/v1/auth/register").send(payload);
        (0, vitest_1.expect)(res.status).toBe(201);
        (0, vitest_1.expect)(res.body.success).toBe(true);
        (0, vitest_1.expect)(res.body.message).toBe("Account created successfully");
        (0, vitest_1.expect)(res.body.data.tokenType).toBe("Bearer");
        (0, vitest_1.expect)(res.body.data.expiresIn).toBe(900);
        (0, vitest_1.expect)(typeof res.body.data.accessToken).toBe("string");
        (0, vitest_1.expect)(res.body.data.user).toMatchObject({
            fullName: "Test User",
            email: "rahul.sharma@example.com",
            phone: "+919876543210",
            accountStatus: "active",
            isEmailVerified: false,
            isPhoneVerified: false,
        });
        (0, vitest_1.expect)(res.body.data.user.id).toMatch(/^[0-9a-f-]{36}$/);
        (0, helpers_js_1.expectNoSecrets)(res.body);
        const cookie = res.headers["set-cookie"].find((c) => c.startsWith("rm_refresh="));
        (0, vitest_1.expect)(cookie).toMatch(/HttpOnly/i);
        (0, vitest_1.expect)(cookie).toMatch(/Path=\/api\/v1\/auth/);
        (0, vitest_1.expect)(cookie).toMatch(/SameSite=Lax/i);
        const stored = await index_js_1.User.scope("withPassword").findOne({ where: { email: "rahul.sharma@example.com" } });
        (0, vitest_1.expect)(stored.passwordHash).toMatch(/^\$2b\$/);
        (0, vitest_1.expect)(stored.passwordHash).not.toContain(payload.password);
    });
    (0, vitest_1.it)("rejects a duplicate email (case-insensitive) with 409", async () => {
        await (0, helpers_js_1.registerUser)({ email: "dup@example.com" });
        const res = await (0, helpers_js_1.api)()
            .post("/api/v1/auth/register")
            .send((0, helpers_js_1.newUserPayload)({ email: "DUP@example.com" }));
        (0, vitest_1.expect)(res.status).toBe(409);
        (0, vitest_1.expect)(res.body).toMatchObject({ success: false, code: "EMAIL_TAKEN" });
        (0, vitest_1.expect)(res.body.errors).toEqual([{ field: "email", message: "Email is already registered" }]);
    });
    (0, vitest_1.it)("rejects a duplicate phone in a different format with 409", async () => {
        await (0, helpers_js_1.registerUser)({ phone: "9123456789" });
        const res = await (0, helpers_js_1.api)()
            .post("/api/v1/auth/register")
            .send((0, helpers_js_1.newUserPayload)({ phone: "+91 91234 56789" }));
        (0, vitest_1.expect)(res.status).toBe(409);
        (0, vitest_1.expect)(res.body.code).toBe("PHONE_TAKEN");
        (0, vitest_1.expect)(res.body.errors[0].field).toBe("phone");
    });
    (0, vitest_1.it)("allows registering without a phone number", async () => {
        const res = await (0, helpers_js_1.api)().post("/api/v1/auth/register").send((0, helpers_js_1.newUserPayload)({ phone: undefined }));
        (0, vitest_1.expect)(res.status).toBe(201);
        (0, vitest_1.expect)(res.body.data.user.phone).toBeNull();
    });
    (0, vitest_1.it)("returns 422 with field errors for invalid data", async () => {
        const res = await (0, helpers_js_1.api)().post("/api/v1/auth/register").send({
            fullName: "R",
            email: "not-an-email",
            phone: "12345",
            password: "short",
        });
        (0, vitest_1.expect)(res.status).toBe(422);
        (0, vitest_1.expect)(res.body).toMatchObject({ success: false, message: "Validation failed", code: "VALIDATION_ERROR" });
        const fields = res.body.errors.map((e) => e.field);
        (0, vitest_1.expect)(fields).toEqual(vitest_1.expect.arrayContaining(["fullName", "email", "phone", "password"]));
    });
    (0, vitest_1.it)("rejects passwords without a number and passwords over 72 bytes", async () => {
        const noDigit = await (0, helpers_js_1.api)().post("/api/v1/auth/register").send((0, helpers_js_1.newUserPayload)({ password: "OnlyLettersHere" }));
        (0, vitest_1.expect)(noDigit.status).toBe(422);
        const tooLong = await (0, helpers_js_1.api)().post("/api/v1/auth/register").send((0, helpers_js_1.newUserPayload)({ password: `a1${"x".repeat(80)}` }));
        (0, vitest_1.expect)(tooLong.status).toBe(422);
    });
    (0, vitest_1.it)("rejects unknown fields such as a self-assigned role", async () => {
        const res = await (0, helpers_js_1.api)().post("/api/v1/auth/register").send((0, helpers_js_1.newUserPayload)({ role: "admin" }));
        (0, vitest_1.expect)(res.status).toBe(422);
        (0, vitest_1.expect)(await index_js_1.User.count()).toBe(0);
    });
    (0, vitest_1.it)("returns 400 for malformed JSON", async () => {
        const res = await (0, helpers_js_1.api)().post("/api/v1/auth/register").set("Content-Type", "application/json").send("{bad");
        (0, vitest_1.expect)(res.status).toBe(400);
        (0, vitest_1.expect)(res.body).toMatchObject({ success: false, code: "BAD_REQUEST", errors: [] });
    });
});
(0, vitest_1.describe)("POST /api/v1/auth/login", () => {
    (0, vitest_1.it)("logs in with valid credentials", async () => {
        const { payload } = await (0, helpers_js_1.registerUser)();
        const res = await (0, helpers_js_1.api)().post("/api/v1/auth/login").send({ email: payload.email.toUpperCase(), password: payload.password });
        (0, vitest_1.expect)(res.status).toBe(200);
        (0, vitest_1.expect)(res.body.data.accessToken).toBeTruthy();
        (0, vitest_1.expect)(res.body.data.user.email).toBe(payload.email);
        (0, vitest_1.expect)((0, helpers_js_1.getRefreshCookie)(res.headers["set-cookie"])).toMatch(/^rm_refresh=.+/);
        (0, helpers_js_1.expectNoSecrets)(res.body);
        const user = await index_js_1.User.findOne({ where: { email: payload.email } });
        (0, vitest_1.expect)(user.lastLoginAt).toBeInstanceOf(Date);
    });
    (0, vitest_1.it)("returns the same generic 401 for a wrong password and an unknown email", async () => {
        const { payload } = await (0, helpers_js_1.registerUser)();
        const wrongPassword = await (0, helpers_js_1.api)().post("/api/v1/auth/login").send({ email: payload.email, password: "WrongPassword1" });
        const unknownEmail = await (0, helpers_js_1.api)().post("/api/v1/auth/login").send({ email: "nobody@example.com", password: "WrongPassword1" });
        for (const res of [wrongPassword, unknownEmail]) {
            (0, vitest_1.expect)(res.status).toBe(401);
            (0, vitest_1.expect)(res.body).toMatchObject({ success: false, code: "INVALID_CREDENTIALS", message: "Invalid email or password" });
            (0, vitest_1.expect)(res.headers["set-cookie"]).toBeUndefined();
        }
    });
    (0, vitest_1.it)("returns 403 for a suspended account with the correct password", async () => {
        const { payload } = await (0, helpers_js_1.registerUser)();
        await index_js_1.User.update({ accountStatus: "suspended" }, { where: { email: payload.email } });
        const res = await (0, helpers_js_1.api)().post("/api/v1/auth/login").send({ email: payload.email, password: payload.password });
        (0, vitest_1.expect)(res.status).toBe(403);
        (0, vitest_1.expect)(res.body.code).toBe("ACCOUNT_SUSPENDED");
    });
    (0, vitest_1.it)("returns 422 when fields are missing", async () => {
        const res = await (0, helpers_js_1.api)().post("/api/v1/auth/login").send({ email: "a@example.com" });
        (0, vitest_1.expect)(res.status).toBe(422);
        (0, vitest_1.expect)(res.body.errors[0].field).toBe("password");
    });
});
(0, vitest_1.describe)("GET /api/v1/auth/me (authentication middleware)", () => {
    (0, vitest_1.it)("returns the authenticated user", async () => {
        const { token, user } = await (0, helpers_js_1.registerUser)();
        const res = await (0, helpers_js_1.api)().get("/api/v1/auth/me").set((0, helpers_js_1.bearer)(token));
        (0, vitest_1.expect)(res.status).toBe(200);
        (0, vitest_1.expect)(res.body.data.user.id).toBe(user.id);
        (0, helpers_js_1.expectNoSecrets)(res.body);
    });
    (0, vitest_1.it)("returns 401 when the token is missing", async () => {
        const res = await (0, helpers_js_1.api)().get("/api/v1/auth/me");
        (0, vitest_1.expect)(res.status).toBe(401);
        (0, vitest_1.expect)(res.body.code).toBe("AUTH_TOKEN_MISSING");
    });
    (0, vitest_1.it)("returns 401 for a malformed Authorization header", async () => {
        const res = await (0, helpers_js_1.api)().get("/api/v1/auth/me").set("Authorization", "Token abc");
        (0, vitest_1.expect)(res.status).toBe(401);
        (0, vitest_1.expect)(res.body.code).toBe("AUTH_TOKEN_INVALID");
    });
    (0, vitest_1.it)("returns 401 for an expired token", async () => {
        const { user } = await (0, helpers_js_1.registerUser)();
        const expired = jsonwebtoken_1.default.sign({ typ: "access", exp: Math.floor(Date.now() / 1000) - 60 }, SECRET, { algorithm: jwt_js_1.jwtSettings.ALGORITHM, subject: user.id, issuer: jwt_js_1.jwtSettings.ISSUER, audience: jwt_js_1.jwtSettings.AUDIENCE });
        const res = await (0, helpers_js_1.api)().get("/api/v1/auth/me").set((0, helpers_js_1.bearer)(expired));
        (0, vitest_1.expect)(res.status).toBe(401);
        (0, vitest_1.expect)(res.body.code).toBe("AUTH_TOKEN_EXPIRED");
    });
    (0, vitest_1.it)("returns 401 for tokens with a bad signature, wrong audience or alg=none", async () => {
        const { user, token } = await (0, helpers_js_1.registerUser)();
        const opts = { subject: user.id, issuer: jwt_js_1.jwtSettings.ISSUER, audience: jwt_js_1.jwtSettings.AUDIENCE, expiresIn: 300 };
        const wrongSecret = jsonwebtoken_1.default.sign({ typ: "access" }, "another-secret-that-is-long-enough-123456", opts);
        const wrongAudience = jsonwebtoken_1.default.sign({ typ: "access" }, SECRET, { ...opts, audience: "someone-else" });
        const [header, payload] = token.split(".");
        const algNone = `${Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url")}.${payload}.`;
        const tamperedPayload = `${header}.${Buffer.from(JSON.stringify({ sub: "x" })).toString("base64url")}.${token.split(".")[2]}`;
        for (const bad of [wrongSecret, wrongAudience, algNone, tamperedPayload]) {
            const res = await (0, helpers_js_1.api)().get("/api/v1/auth/me").set((0, helpers_js_1.bearer)(bad));
            (0, vitest_1.expect)(res.status).toBe(401);
            (0, vitest_1.expect)(res.body.code).toBe("AUTH_TOKEN_INVALID");
        }
    });
    (0, vitest_1.it)("rejects a valid token once the account is suspended", async () => {
        const { token, payload } = await (0, helpers_js_1.registerUser)();
        await index_js_1.User.update({ accountStatus: "suspended" }, { where: { email: payload.email } });
        const res = await (0, helpers_js_1.api)().get("/api/v1/auth/me").set((0, helpers_js_1.bearer)(token));
        (0, vitest_1.expect)(res.status).toBe(403);
    });
});
(0, vitest_1.describe)("POST /api/v1/auth/refresh", () => {
    (0, vitest_1.it)("rotates the refresh token and issues a new access token", async () => {
        const { refreshCookie } = await (0, helpers_js_1.registerUser)();
        const res = await (0, helpers_js_1.api)().post("/api/v1/auth/refresh").set("Cookie", refreshCookie);
        (0, vitest_1.expect)(res.status).toBe(200);
        (0, vitest_1.expect)(res.body.data.accessToken).toBeTruthy();
        const rotated = (0, helpers_js_1.getRefreshCookie)(res.headers["set-cookie"]);
        (0, vitest_1.expect)(rotated).not.toBe(refreshCookie);
        const me = await (0, helpers_js_1.api)().get("/api/v1/auth/me").set((0, helpers_js_1.bearer)(res.body.data.accessToken));
        (0, vitest_1.expect)(me.status).toBe(200);
    });
    (0, vitest_1.it)("detects reuse of a rotated token and revokes the whole session", async () => {
        const { refreshCookie } = await (0, helpers_js_1.registerUser)();
        const first = await (0, helpers_js_1.api)().post("/api/v1/auth/refresh").set("Cookie", refreshCookie);
        const rotated = (0, helpers_js_1.getRefreshCookie)(first.headers["set-cookie"]);
        const replay = await (0, helpers_js_1.api)().post("/api/v1/auth/refresh").set("Cookie", refreshCookie);
        (0, vitest_1.expect)(replay.status).toBe(401);
        (0, vitest_1.expect)(replay.body.code).toBe("REFRESH_TOKEN_INVALID");
        // The legitimate (rotated) token is now revoked too.
        const afterReuse = await (0, helpers_js_1.api)().post("/api/v1/auth/refresh").set("Cookie", rotated);
        (0, vitest_1.expect)(afterReuse.status).toBe(401);
        (0, vitest_1.expect)(await index_js_1.RefreshToken.count({ where: { revokedAt: null } })).toBe(0);
    });
    (0, vitest_1.it)("returns 401 without a refresh cookie", async () => {
        const res = await (0, helpers_js_1.api)().post("/api/v1/auth/refresh");
        (0, vitest_1.expect)(res.status).toBe(401);
    });
    (0, vitest_1.it)("returns 403 for a cross-site origin that is not allowed", async () => {
        const { refreshCookie } = await (0, helpers_js_1.registerUser)();
        const res = await (0, helpers_js_1.api)().post("/api/v1/auth/refresh").set("Cookie", refreshCookie).set("Origin", "https://evil.example");
        (0, vitest_1.expect)(res.status).toBe(403);
        (0, vitest_1.expect)(res.body.code).toBe("ORIGIN_NOT_ALLOWED");
    });
});
(0, vitest_1.describe)("POST /api/v1/auth/logout", () => {
    (0, vitest_1.it)("revokes the refresh session, clears the cookie and is honest about the access token", async () => {
        const { refreshCookie, token } = await (0, helpers_js_1.registerUser)();
        const res = await (0, helpers_js_1.api)().post("/api/v1/auth/logout").set("Cookie", refreshCookie);
        (0, vitest_1.expect)(res.status).toBe(200);
        (0, vitest_1.expect)(res.body.data.sessionRevoked).toBe(true);
        (0, vitest_1.expect)(res.body.data.note).toMatch(/remains valid until it expires/);
        (0, vitest_1.expect)(String(res.headers["set-cookie"])).toMatch(/rm_refresh=;/);
        const refresh = await (0, helpers_js_1.api)().post("/api/v1/auth/refresh").set("Cookie", refreshCookie);
        (0, vitest_1.expect)(refresh.status).toBe(401);
        // Documented limitation: stateless access tokens keep working until expiry.
        const me = await (0, helpers_js_1.api)().get("/api/v1/auth/me").set((0, helpers_js_1.bearer)(token));
        (0, vitest_1.expect)(me.status).toBe(200);
    });
    (0, vitest_1.it)("succeeds without a cookie (idempotent)", async () => {
        const res = await (0, helpers_js_1.api)().post("/api/v1/auth/logout");
        (0, vitest_1.expect)(res.status).toBe(200);
        (0, vitest_1.expect)(res.body.data.sessionRevoked).toBe(false);
    });
});
