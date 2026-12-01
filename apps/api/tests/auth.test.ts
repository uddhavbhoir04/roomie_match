import jwt from "jsonwebtoken";
import { describe, expect, it } from "vitest";

import { RefreshToken, User } from "../src/models/index.js";
import { jwtSettings } from "../src/utils/jwt.js";
import { api, bearer, expectNoSecrets, getRefreshCookie, newUserPayload, registerUser } from "./helpers.js";

const SECRET = process.env.JWT_ACCESS_SECRET!;

describe("POST /api/v1/auth/register", () => {
  it("creates an account, returns a token and safe user, and sets an httpOnly refresh cookie", async () => {
    const payload = newUserPayload({ email: "Rahul.Sharma@Example.com", phone: "9876543210" });
    const res = await api().post("/api/v1/auth/register").send(payload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("Account created successfully");
    expect(res.body.data.tokenType).toBe("Bearer");
    expect(res.body.data.expiresIn).toBe(900);
    expect(typeof res.body.data.accessToken).toBe("string");
    expect(res.body.data.user).toMatchObject({
      fullName: "Test User",
      email: "rahul.sharma@example.com",
      phone: "+919876543210",
      accountStatus: "active",
      isEmailVerified: false,
      isPhoneVerified: false,
    });
    expect(res.body.data.user.id).toMatch(/^[0-9a-f-]{36}$/);
    expectNoSecrets(res.body);

    const cookie = (res.headers["set-cookie"] as unknown as string[]).find((c) => c.startsWith("rm_refresh="))!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
    expect(cookie).toMatch(/SameSite=Lax/i);

    const stored = await User.scope("withPassword").findOne({ where: { email: "rahul.sharma@example.com" } });
    expect(stored!.passwordHash).toMatch(/^\$2b\$/);
    expect(stored!.passwordHash).not.toContain(payload.password);
  });

  it("rejects a duplicate email (case-insensitive) with 409", async () => {
    await registerUser({ email: "dup@example.com" });
    const res = await api()
      .post("/api/v1/auth/register")
      .send(newUserPayload({ email: "DUP@example.com" }));

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ success: false, code: "EMAIL_TAKEN" });
    expect(res.body.errors).toEqual([{ field: "email", message: "Email is already registered" }]);
  });

  it("rejects a duplicate phone in a different format with 409", async () => {
    await registerUser({ phone: "9123456789" });
    const res = await api()
      .post("/api/v1/auth/register")
      .send(newUserPayload({ phone: "+91 91234 56789" }));

    expect(res.status).toBe(409);
    expect(res.body.code).toBe("PHONE_TAKEN");
    expect(res.body.errors[0].field).toBe("phone");
  });

  it("allows registering without a phone number", async () => {
    const res = await api().post("/api/v1/auth/register").send(newUserPayload({ phone: undefined }));
    expect(res.status).toBe(201);
    expect(res.body.data.user.phone).toBeNull();
  });

  it("returns 422 with field errors for invalid data", async () => {
    const res = await api().post("/api/v1/auth/register").send({
      fullName: "R",
      email: "not-an-email",
      phone: "12345",
      password: "short",
    });

    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({ success: false, message: "Validation failed", code: "VALIDATION_ERROR" });
    const fields = res.body.errors.map((e: { field: string }) => e.field);
    expect(fields).toEqual(expect.arrayContaining(["fullName", "email", "phone", "password"]));
  });

  it("rejects passwords without a number and passwords over 72 bytes", async () => {
    const noDigit = await api().post("/api/v1/auth/register").send(newUserPayload({ password: "OnlyLettersHere" }));
    expect(noDigit.status).toBe(422);
    const tooLong = await api().post("/api/v1/auth/register").send(newUserPayload({ password: `a1${"x".repeat(80)}` }));
    expect(tooLong.status).toBe(422);
  });

  it("rejects unknown fields such as a self-assigned role", async () => {
    const res = await api().post("/api/v1/auth/register").send(newUserPayload({ role: "admin" }));
    expect(res.status).toBe(422);
    expect(await User.count()).toBe(0);
  });

  it("returns 400 for malformed JSON", async () => {
    const res = await api().post("/api/v1/auth/register").set("Content-Type", "application/json").send("{bad");
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ success: false, code: "BAD_REQUEST", errors: [] });
  });
});

describe("POST /api/v1/auth/login", () => {
  it("logs in with valid credentials", async () => {
    const { payload } = await registerUser();
    const res = await api().post("/api/v1/auth/login").send({ email: payload.email.toUpperCase(), password: payload.password });

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user.email).toBe(payload.email);
    expect(getRefreshCookie(res.headers["set-cookie"])).toMatch(/^rm_refresh=.+/);
    expectNoSecrets(res.body);

    const user = await User.findOne({ where: { email: payload.email } });
    expect(user!.lastLoginAt).toBeInstanceOf(Date);
  });

  it("returns the same generic 401 for a wrong password and an unknown email", async () => {
    const { payload } = await registerUser();
    const wrongPassword = await api().post("/api/v1/auth/login").send({ email: payload.email, password: "WrongPassword1" });
    const unknownEmail = await api().post("/api/v1/auth/login").send({ email: "nobody@example.com", password: "WrongPassword1" });

    for (const res of [wrongPassword, unknownEmail]) {
      expect(res.status).toBe(401);
      expect(res.body).toMatchObject({ success: false, code: "INVALID_CREDENTIALS", message: "Invalid email or password" });
      expect(res.headers["set-cookie"]).toBeUndefined();
    }
  });

  it("returns 403 for a suspended account with the correct password", async () => {
    const { payload } = await registerUser();
    await User.update({ accountStatus: "suspended" }, { where: { email: payload.email } });
    const res = await api().post("/api/v1/auth/login").send({ email: payload.email, password: payload.password });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("ACCOUNT_SUSPENDED");
  });

  it("returns 422 when fields are missing", async () => {
    const res = await api().post("/api/v1/auth/login").send({ email: "a@example.com" });
    expect(res.status).toBe(422);
    expect(res.body.errors[0].field).toBe("password");
  });
});

describe("GET /api/v1/auth/me (authentication middleware)", () => {
  it("returns the authenticated user", async () => {
    const { token, user } = await registerUser();
    const res = await api().get("/api/v1/auth/me").set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.data.user.id).toBe(user.id);
    expectNoSecrets(res.body);
  });

  it("returns 401 when the token is missing", async () => {
    const res = await api().get("/api/v1/auth/me");
    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_TOKEN_MISSING");
  });

  it("returns 401 for a malformed Authorization header", async () => {
    const res = await api().get("/api/v1/auth/me").set("Authorization", "Token abc");
    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_TOKEN_INVALID");
  });

  it("returns 401 for an expired token", async () => {
    const { user } = await registerUser();
    const expired = jwt.sign(
      { typ: "access", exp: Math.floor(Date.now() / 1000) - 60 },
      SECRET,
      { algorithm: jwtSettings.ALGORITHM, subject: user.id, issuer: jwtSettings.ISSUER, audience: jwtSettings.AUDIENCE },
    );
    const res = await api().get("/api/v1/auth/me").set(bearer(expired));
    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_TOKEN_EXPIRED");
  });

  it("returns 401 for tokens with a bad signature, wrong audience or alg=none", async () => {
    const { user, token } = await registerUser();
    const opts = { subject: user.id, issuer: jwtSettings.ISSUER, audience: jwtSettings.AUDIENCE, expiresIn: 300 };
    const wrongSecret = jwt.sign({ typ: "access" }, "another-secret-that-is-long-enough-123456", opts);
    const wrongAudience = jwt.sign({ typ: "access" }, SECRET, { ...opts, audience: "someone-else" });
    const [header, payload] = token.split(".");
    const algNone = `${Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url")}.${payload}.`;
    const tamperedPayload = `${header}.${Buffer.from(JSON.stringify({ sub: "x" })).toString("base64url")}.${token.split(".")[2]}`;

    for (const bad of [wrongSecret, wrongAudience, algNone, tamperedPayload]) {
      const res = await api().get("/api/v1/auth/me").set(bearer(bad));
      expect(res.status).toBe(401);
      expect(res.body.code).toBe("AUTH_TOKEN_INVALID");
    }
  });

  it("rejects a valid token once the account is suspended", async () => {
    const { token, payload } = await registerUser();
    await User.update({ accountStatus: "suspended" }, { where: { email: payload.email } });
    const res = await api().get("/api/v1/auth/me").set(bearer(token));
    expect(res.status).toBe(403);
  });
});

describe("POST /api/v1/auth/refresh", () => {
  it("rotates the refresh token and issues a new access token", async () => {
    const { refreshCookie } = await registerUser();
    const res = await api().post("/api/v1/auth/refresh").set("Cookie", refreshCookie);

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
    const rotated = getRefreshCookie(res.headers["set-cookie"]);
    expect(rotated).not.toBe(refreshCookie);

    const me = await api().get("/api/v1/auth/me").set(bearer(res.body.data.accessToken));
    expect(me.status).toBe(200);
  });

  it("detects reuse of a rotated token and revokes the whole session", async () => {
    const { refreshCookie } = await registerUser();
    const first = await api().post("/api/v1/auth/refresh").set("Cookie", refreshCookie);
    const rotated = getRefreshCookie(first.headers["set-cookie"]);

    const replay = await api().post("/api/v1/auth/refresh").set("Cookie", refreshCookie);
    expect(replay.status).toBe(401);
    expect(replay.body.code).toBe("REFRESH_TOKEN_INVALID");

    // The legitimate (rotated) token is now revoked too.
    const afterReuse = await api().post("/api/v1/auth/refresh").set("Cookie", rotated);
    expect(afterReuse.status).toBe(401);
    expect(await RefreshToken.count({ where: { revokedAt: null } })).toBe(0);
  });

  it("returns 401 without a refresh cookie", async () => {
    const res = await api().post("/api/v1/auth/refresh");
    expect(res.status).toBe(401);
  });

  it("returns 403 for a cross-site origin that is not allowed", async () => {
    const { refreshCookie } = await registerUser();
    const res = await api().post("/api/v1/auth/refresh").set("Cookie", refreshCookie).set("Origin", "https://evil.example");
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("ORIGIN_NOT_ALLOWED");
  });
});

describe("POST /api/v1/auth/logout", () => {
  it("revokes the refresh session, clears the cookie and is honest about the access token", async () => {
    const { refreshCookie, token } = await registerUser();
    const res = await api().post("/api/v1/auth/logout").set("Cookie", refreshCookie);

    expect(res.status).toBe(200);
    expect(res.body.data.sessionRevoked).toBe(true);
    expect(res.body.data.note).toMatch(/remains valid until it expires/);
    expect(String(res.headers["set-cookie"])).toMatch(/rm_refresh=;/);

    const refresh = await api().post("/api/v1/auth/refresh").set("Cookie", refreshCookie);
    expect(refresh.status).toBe(401);

    // Documented limitation: stateless access tokens keep working until expiry.
    const me = await api().get("/api/v1/auth/me").set(bearer(token));
    expect(me.status).toBe(200);
  });

  it("succeeds without a cookie (idempotent)", async () => {
    const res = await api().post("/api/v1/auth/logout");
    expect(res.status).toBe(200);
    expect(res.body.data.sessionRevoked).toBe(false);
  });
});
