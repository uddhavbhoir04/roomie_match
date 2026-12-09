# RoomieMatch — API Conventions

Applies to every endpoint in `apps/api`. Implemented so far: the envelope, error handling, request IDs, health, auth, profile, lifestyle, and (Phase 3A) discovery, matches, saved profiles and blocks. Sections marked planned are the contract for later phases.

## 1. Base URL & versioning

| Environment | Base URL |
|---|---|
| Local | `http://localhost:4000/api` |
| Production | `https://api.roomiematch.in/api` *(placeholder domain)* |

- **Unversioned operational endpoints:** `/api/health`, `/api/health/db`.
- **Product endpoints are versioned:** `/api/v1/...`. Breaking changes ship as `/api/v2` with v1 kept alive for a published deprecation window (minimum 90 days; announced via `Deprecation` and `Sunset` headers).

## 2. Implemented endpoints

Phase 1: health. Phase 2A: auth, profile, lifestyle. Phase 3A: discovery, matches, saved profiles, blocks. Full request/response examples are in [`apps/api/README.md`](../apps/api/README.md#endpoints); a Postman collection is in `apps/api/postman/`.

| Method | Path | Auth |
|---|---|---|
| GET | `/api/health` | — |
| GET | `/api/health/db` | — |
| POST | `/api/v1/auth/register` | — |
| POST | `/api/v1/auth/login` | — |
| POST | `/api/v1/auth/refresh` | refresh cookie |
| POST | `/api/v1/auth/logout` | refresh cookie |
| GET | `/api/v1/auth/me` | Bearer |
| POST | `/api/v1/profile` | Bearer |
| GET / PUT | `/api/v1/profile/me` | Bearer |
| GET | `/api/v1/profile/completion` | Bearer |
| POST | `/api/v1/lifestyle` | Bearer |
| GET / PUT | `/api/v1/lifestyle/me` | Bearer |
| POST / GET | `/api/v1/lifestyle/preferences` | Bearer |
| GET | `/api/v1/discovery` | Bearer |
| GET | `/api/v1/discovery/profiles/{userId}` | Bearer |
| POST | `/api/v1/discovery/action` | Bearer |
| GET | `/api/v1/discovery/stats` | Bearer |
| GET | `/api/v1/matches` | Bearer |
| GET / DELETE | `/api/v1/matches/{matchId}` | Bearer |
| POST / DELETE | `/api/v1/saved-profiles/{userId}` | Bearer |
| GET | `/api/v1/saved-profiles` | Bearer |
| POST / DELETE | `/api/v1/blocks/{userId}` | Bearer |
| GET | `/api/v1/blocks` | Bearer |
| GET | `/api/v1/chat/conversations` | Bearer |
| GET / DELETE | `/api/v1/chat/conversations/{conversationId}` | Bearer |
| GET / POST | `/api/v1/chat/conversations/{conversationId}/messages` | Bearer |
| POST | `/api/v1/chat/conversations/{conversationId}/read` | Bearer |
| GET | `/api/v1/chat/unread-count` | Bearer |
| GET | `/api/v1/notifications` | Bearer |
| GET | `/api/v1/notifications/unread-count` | Bearer |
| PATCH | `/api/v1/notifications/{notificationId}/read` | Bearer |
| PATCH | `/api/v1/notifications/read-all` | Bearer |
| POST / DELETE | `/api/v1/users/{userId}/block` | Bearer |
| GET | `/api/v1/users/blocked` | Bearer |
| POST | `/api/v1/users/{userId}/report` | Bearer |
| POST | `/api/v1/auth/send-verification-email` | Bearer |
| POST | `/api/v1/auth/verify-email` | — |
| GET | `/api/v1/auth/email-verification-status` | Bearer |
| POST | `/api/v1/verification/submit` | Bearer (multipart) |
| GET | `/api/v1/verification/me` | Bearer |
| POST | `/api/v1/verification/resubmit` | Bearer (multipart) |
| GET | `/api/v1/safety/guidelines` | — |
| GET / PATCH | `/api/v1/admin/verifications/*` | Bearer (`admin`/`super_admin`) |
| GET / PATCH | `/api/v1/admin/reports/*` | Bearer (`admin`/`super_admin`) |
| GET / PATCH | `/api/v1/admin/users/*` | Bearer (`admin`/`super_admin`) |
| GET | `/api/v1/admin/audit-logs` | Bearer (`admin`/`super_admin`) |
| GET / POST | `/api/v1/listings` | Public GET / Bearer POST |
| GET / PUT / DELETE | `/api/v1/listings/{listingId}` | Public/Owner GET / Bearer PUT,DELETE |
| GET | `/api/v1/listings/amenities` | — |
| GET | `/api/v1/listings/my-listings` | Bearer |
| POST / DELETE / PATCH | `/api/v1/listings/{listingId}/images*` | Bearer |
| POST | `/api/v1/listings/{listingId}/report` | Bearer |
| POST | `/api/v1/listings/{listingId}/enquire` | Bearer |
| GET / POST / DELETE | `/api/v1/saved-listings*` | Bearer |
| GET / PATCH | `/api/v1/admin/listings*` & `listing-reports*` | Bearer (`admin`/`super_admin`) |

`{userId}` and `{matchId}` are public UUIDs. Phase 3A follows its spec where it differs from the general guidance below:
- unmatching is `DELETE /matches/{matchId}`, which changes the status and never deletes the row;
- discovery uses `sortBy=` and `minBudget` / `maxBudget`;
- lists use offset pagination (see §6).

`GET /api/health` → `200 { "success": true, "message": "RoomieMatch API is running", "data": null }` (no database access; safe for uptime checks).
`GET /api/health/db` → `200` with `{ "database": "up", "latencyMs": n }`, or `503 SERVICE_UNAVAILABLE`.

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
| 413 | `PAYLOAD_TOO_LARGE` | Body exceeds 100 kb |
| 422 | `VALIDATION_ERROR` | Body/params fail zod validation |
| 429 | `RATE_LIMITED` | Too many requests (`Retry-After` header) |
| 500 | `INTERNAL_ERROR` | Unexpected; message hidden in production |
| 503 | `SERVICE_UNAVAILABLE` | Dependency down |

## 5. Response envelope

**Success**

```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": { }
}
```

`data` is always present (`null` when there is nothing to return).

**Error**

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "budgetMax", "message": "budgetMin must be less than or equal to budgetMax" }],
  "code": "VALIDATION_ERROR",
  "requestId": "2e9d287a-d661-4009-a28b-9398a1497f39"
}
```

- `errors` is always an array of `{ field, message }`. `field` is a dot path (`preferences.1.preferenceValue`), or `null` for request-level errors; the array is empty when nothing is field-specific.
- `code` is stable and machine-readable; clients branch on `code`, never on `message`. Codes in use: `BAD_REQUEST`, `VALIDATION_ERROR`, `AUTH_TOKEN_MISSING`, `AUTH_TOKEN_INVALID`, `AUTH_TOKEN_EXPIRED`, `INVALID_CREDENTIALS`, `REFRESH_TOKEN_INVALID`, `ACCOUNT_SUSPENDED`, `ORIGIN_NOT_ALLOWED`, `FORBIDDEN`, `NOT_FOUND`, `EMAIL_TAKEN`, `PHONE_TAKEN`, `CONFLICT`, `PROFILE_INCOMPLETE` (403: discovery needs a complete profile), `ALREADY_MATCHED` (409), `CONVERSATION_READ_ONLY` (403: cannot send messages in an ended match), `PAYLOAD_TOO_LARGE`, `RATE_LIMITED`, `SERVICE_UNAVAILABLE`, `INTERNAL_ERROR`.
- `requestId` matches the `X-Request-Id` response header and the server logs; include it in support tickets.
- 500 responses hide internal details in production. Stack traces and SQL are never returned.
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
- Offset pagination only for small admin tables.

**Phase 3A exception:** the Phase 3A spec requires `page` / `limit` with `{ page, limit, total, totalPages }` inside `data.pagination`, and discovery, matches and saved profiles follow it.
- Discovery is scored in memory over a capped candidate pool, so offset pages over the sorted result are cheap.
- Pages can shift after likes or passes, so swipe clients should re-request page 1.
- Matches and saved profiles can move to cursors when those lists grow.

## 7. Filtering & sorting

- Filters as query params: `?city=mumbai&locality=powai&budgetMax=20000`.
- Sorting: `?sort=-createdAt` (`-` = descending); only whitelisted fields.

## 8. Validation

Implemented with zod (`src/middlewares/validate.middleware.ts`).

- Every route validates `params` and `body` with zod schemas in `<module>.validator.ts` before the controller runs; parsed (normalised) values replace the raw input.
- Body schemas are **strict**: unknown fields (e.g. `userId`, `role`, `profileCompletionPercentage`) are rejected with 422, never silently ignored or persisted.
- Failures return `422 VALIDATION_ERROR` with every problem listed in `errors[]`.
- Business rules that need stored data (budget order across partial updates, localities valid for the city) are checked in services and use the same 422 shape.

## 9. Authentication (implemented in Phase 2A)

- **Register / login:** email + password (`POST /api/v1/auth/register`, `/login`). Phone OTP login is a later addition; the phone number is collected (optional, unique) but not yet verified.
- **Access token:** JWT HS256, 15 min (`ACCESS_TOKEN_TTL_SECONDS`), returned in the JSON body and sent as `Authorization: Bearer <token>`. Claims: `sub` = user public UUID, `typ: "access"`, `iss: roomiematch-api`, `aud: roomiematch-app`.
- **Refresh token:** opaque 256-bit value in the httpOnly cookie `rm_refresh` (path `/api/v1/auth`, 30 days, `Secure`/`SameSite` from env). Stored as a SHA-256 hash, rotated on every `POST /auth/refresh`; reuse of a rotated token revokes the whole session family.
- **Logout** revokes the refresh session and clears the cookie. Access tokens are stateless and stay valid until expiry (≤ 15 min); the API says so in the logout response.
- **Ownership:** `requireAuth` resolves the user from the token and checks they're still `active`. Services act only on `req.auth.userId`. Body schemas are strict, so an injected `userId` is rejected with 422.
- **CSRF:** cookie-authenticated endpoints (`refresh`, `logout`) reject browser requests whose `Origin` isn't in `CORS_ORIGINS`.
- Admin endpoints (later) will live under `/api/v1/admin/*`, require `role = admin`, and be audit-logged.

## 10. Rate limiting

Implemented (in-memory, per instance; move to Redis before scaling horizontally):

| Scope | Limit |
|---|---|
| Failed logins | 5 / 15 min per IP + email (`LOGIN_RATE_LIMIT_MAX`); successful logins don't count |
| All `/api/v1/auth/*` | 50 / 15 min per IP (`AUTH_RATE_LIMIT_MAX`) |

Planned: likes (100/day free tier), messages (60/min), general API (300/min per user).

Responses carry `RateLimit` / `RateLimit-Policy` headers (IETF draft-8); exceeding a limit returns `429 RATE_LIMITED`.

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
