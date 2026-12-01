/**
 * TEST-ONLY API mocks (MSW). Never imported by application code.
 * Response bodies follow the real contract in apps/api/README.md.
 */
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

export const API = "http://api.test/api";

export const fakeUser = {
  id: "11111111-1111-4111-8111-111111111111",
  fullName: "Test Person",
  email: "test@example.com",
  phone: null,
  role: "user",
  accountStatus: "active",
  isEmailVerified: false,
  isPhoneVerified: false,
  createdAt: "2026-12-01T00:00:00.000Z",
};

export const session = (token = "access-token-1") => ({
  user: fakeUser,
  accessToken: token,
  tokenType: "Bearer",
  expiresIn: 900,
});

export const ok = (data: unknown, message = "OK", status = 200) =>
  HttpResponse.json({ success: true, message, data }, { status });

export const fail = (status: number, code: string, message: string, errors: { field: string | null; message: string }[] = []) =>
  HttpResponse.json({ success: false, message, errors, code, requestId: "req-test" }, { status });

export const server = setupServer();
export { http, HttpResponse };
