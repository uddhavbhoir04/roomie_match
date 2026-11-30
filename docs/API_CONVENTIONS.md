# RoomieMatch — API Conventions

Applies to every endpoint in `apps/api`. Phase 1 implements the envelope, error handling, request IDs and the health endpoints; the rest of this document is the contract for Phase 2+.

## 1. Base URL & versioning

| Environment | Base URL |
|---|---|
| Local | `http://localhost:4000/api` |
| Production | `https://api.roomiematch.in/api` *(placeholder domain)* |

- **Unversioned operational endpoints:** `/api/health`, `/api/health/db`.
- **Product endpoints are versioned:** `/api/v1/...`. Breaking changes ship as `/api/v2` with v1 kept alive for a published deprecation window (minimum 90 days; announced via `Deprecation` and `Sunset` headers).

## 2. Implemented endpoints (Phase 1)

### `GET /api/health`
Liveness. Does not touch the database (safe for frequent uptime checks).

```json
200 OK
{ "success": true, "message": "RoomieMatch API is running" }
```

### `GET /api/health/db`
Readiness of MySQL (`SELECT 1`).

```json
200 OK
{ "success": true, "message": "Database is reachable", "data": { "database": "up", "latencyMs": 1 } }
```
```json
503 Service Unavailable
{ "success": false, "error": { "code": "SERVICE_UNAVAILABLE", "message": "Database is unreachable", "requestId": "…" } }
```

## 3. Resource naming

- Plural, kebab-case nouns: `/api/v1/users/me`, `/api/v1/lifestyle-preferences`, `/api/v1/matches/{matchId}/messages`.
- Path IDs are **public UUIDs** (`public_id`), never internal auto-increment IDs.
- `me` refers to the authenticated user: `GET /api/v1/users/me`.
- Actions that don't map to CRUD use a sub-resource verb sparingly: `POST /api/v1/auth/otp/verify`, `POST /api/v1/matches/{id}/unmatch`.
- JSON field names are **camelCase** in the API (`budgetMin`), snake_case in the database (`budget_min`). Mapping happens in Sequelize (`underscored: true`).

## 4. HTTP methods & status codes

| Method | Use | Success |
|---|---|---|
| GET | Read | 200 |
| POST | Create / action | 201 (created) / 200 (action) |
| PUT | Full replace (e.g. all preferences) | 200 |
| PATCH | Partial update | 200 |
| DELETE | Delete / deactivate | 204 (no body) |

| Status | Code | When |
|---|---|---|
| 400 | `BAD_REQUEST` | Malformed JSON, bad query params |
| 401 | `UNAUTHORIZED` | Missing/expired token |
| 403 | `FORBIDDEN` | Authenticated but not allowed (e.g. not a match member) |
| 404 | `NOT_FOUND` | Unknown route or resource (also used instead of 403 to avoid leaking existence) |
| 409 | `CONFLICT` | Duplicate (e.g. phone already registered) |
| 413 | `BAD_REQUEST` | Body exceeds 100 kb |
| 422 | `VALIDATION_ERROR` | Body/params fail zod validation |
| 429 | `RATE_LIMITED` | Too many requests (`Retry-After` header) |
| 500 | `INTERNAL_ERROR` | Unexpected; message hidden in production |
| 503 | `SERVICE_UNAVAILABLE` | Dependency down |

## 5. Response envelope

**Success**

```json
{
  "success": true,
  "message": "Optional human-readable message",
  "data": { },
  "meta": { }
}
```

**Error**

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [{ "path": "budgetMax", "message": "Must be greater than budgetMin" }],
    "requestId": "2e9d287a-d661-4009-a28b-9398a1497f39"
  }
}
```

- `error.code` is stable and machine-readable; clients branch on `code`, never on `message`.
- `requestId` matches the `X-Request-Id` response header and server logs — include it in support tickets.
- Implemented in `src/utils/api-response.ts` (`sendSuccess`, `sendError`) and `src/middlewares/error-handler.ts`.

## 6. Pagination

**Cursor (keyset) pagination** for feeds and lists that grow (messages, matches, likes):

```
GET /api/v1/matches/{id}/messages?limit=30&cursor=eyJpZCI6MTIzNH0
```
```json
{
  "success": true,
  "data": [ … ],
  "meta": { "nextCursor": "eyJpZCI6MTIwNH0", "hasMore": true }
}
```

- `limit`: default 20, max 50.
- `cursor` is opaque (base64url JSON); clients must not construct it.
- Offset pagination (`page`, `pageSize`) only for small admin tables.

## 7. Filtering & sorting

- Filters as query params: `?city=mumbai&locality=powai&budgetMax=20000`.
- Sorting: `?sort=-createdAt` (`-` = descending); only whitelisted fields.

## 8. Validation

- Every route validates `params`, `query` and `body` with **zod** schemas in `<module>.validator.ts` before the controller runs.
- Unknown body fields are stripped (`.strip()`), never persisted.
- Validation failures throw `ZodError` → 422 envelope.

## 9. Authentication (Phase 2 plan)

- Login via phone OTP: `POST /api/v1/auth/otp/request` → `POST /api/v1/auth/otp/verify`.
- **Access token:** JWT, 15 min, sent as `Authorization: Bearer <token>` (mobile) **or** httpOnly cookie `rm_at` (web).
- **Refresh token:** opaque, rotating, 30 days, httpOnly + Secure + SameSite=Lax cookie `rm_rt`, path `/api/v1/auth/refresh`; reuse detection revokes the family.
- CSRF: SameSite cookies + `Origin` check on state-changing requests from the browser.
- Admin endpoints under `/api/v1/admin/*`, require `role = admin`, and are audit-logged.

## 10. Rate limiting (Phase 2+)

Redis-backed, per IP and per user:

| Scope | Limit |
|---|---|
| OTP request | 3 / 10 min per phone, 10 / hour per IP |
| OTP verify | 5 attempts per code |
| Likes | 100 / day (free tier) |
| Messages | 60 / min per user |
| General API | 300 / min per user |

Responses include `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` headers; 429 includes `Retry-After`.

## 11. Headers

| Header | Direction | Notes |
|---|---|---|
| `X-Request-Id` | in/out | Accepted if well-formed (8–64 chars, `[A-Za-z0-9._-]`), otherwise generated |
| `Content-Type: application/json` | in/out | JSON only; body limit 100 kb |
| Security headers | out | Set by Helmet (CSP, HSTS, X-Content-Type-Options, …) |
| `Access-Control-Allow-Origin` | out | Only origins in `CORS_ORIGINS`; credentials allowed |

## 12. Dates, money & enums

- Dates/times: ISO 8601 in UTC (`2026-11-30T09:30:00.000Z`); date-only fields as `YYYY-MM-DD`; time-of-day as `HH:mm` (IST semantics for lifestyle times).
- Money: integers. Rents/budgets in **rupees** (`budgetMin: 15000`); payment amounts in **paise** (`amountPaise: 29900`).
- Enums: lowercase snake_case strings identical to the DB values (`non_negotiable`, `every_few_days`).

## 13. Idempotency

- `POST` endpoints that create payments or messages accept an `Idempotency-Key` header (or `clientMessageId` in chat); duplicates return the original result.
- Likes are naturally idempotent (`UNIQUE (liker, liked)`).
- Razorpay webhooks are de-duplicated by `provider_payment_id`.

## 14. Module checklist for new endpoints

1. Add `<domain>.validator.ts` (zod) → `<domain>.service.ts` → `<domain>.controller.ts` → `<domain>.routes.ts`.
2. Mount the router on `v1Router` in `src/routes/index.ts`.
3. Throw `AppError` for expected failures; never `res.status(...)` from services.
4. Return via `sendSuccess`.
5. Add the endpoint to this document and to the integration test suite (Phase 2: Vitest + Supertest against `createApp()`).
