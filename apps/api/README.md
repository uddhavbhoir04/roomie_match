# RoomieMatch API

Express 5 + TypeScript + Sequelize 6 + MySQL 8 backend for RoomieMatch.

**Phase 2A:** registration, login, JWT authentication with refresh-token rotation, profile management, lifestyle questionnaire, roommate preferences and profile-completion tracking.

**Phase 3A:** roommate discovery, bidirectional compatibility scoring with hard constraints, like/pass, mutual matches, unmatching, saved profiles, blocking and discovery stats. The matching formula is documented in [`docs/MATCHING.md`](../../docs/MATCHING.md).

Chat, verification, listings and payments come in later phases.

- [Stack & structure](#stack--structure)
- [Setup](#setup) · [Database](#database) · [Running](#running) · [Testing](#testing)
- [Authentication](#authentication) · [Response format](#response-format)
- [Endpoints](#endpoints) · [Discovery & matching](#discovery--matching-phase-3a) · [Reference values](#reference-values)
- [Postman collection](#postman-collection) · [Notes for frontend developers](#notes-for-frontend-developers)

---

## Stack & structure

| Concern | Choice |
|---|---|
| Runtime | Node.js ≥ 20.9 (tested on 24), ESM, TypeScript |
| HTTP | Express 5 (async errors handled natively), Helmet, CORS, cookie-parser |
| Validation | zod (strict schemas: unknown fields are rejected) |
| Database | MySQL 8.0.17+ via Sequelize 6 / mysql2; migrations & seeders with Umzug |
| Auth | bcrypt passwords, HS256 JWT access tokens, rotating opaque refresh tokens |
| Rate limiting | express-rate-limit (in-memory) |
| Logging | pino / pino-http (structured JSON, request IDs) |
| Tests | Vitest + Supertest against a real MySQL test database |

```
apps/api/
├── src/
│   ├── app.ts / server.ts          # app factory · boot + graceful shutdown
│   ├── config/                     # env.ts (zod-validated), logger.ts, locations.ts (supported cities)
│   ├── constants/lifestyle.ts      # allowed enum values (single source for models & validators)
│   ├── database/
│   │   ├── sequelize.ts            # connection
│   │   ├── migrator.ts · cli.ts    # Umzug runners + CLI
│   │   ├── migrations/             # one file per table + ordered index.ts
│   │   └── seeders/                # fictional demo users
│   ├── models/                     # User, UserProfile, UserLocation, LifestyleProfile, LifestylePreference, RefreshToken,
│   │                               # UserLike, Match, SavedProfile, UserBlock, ProfileView
│   ├── middlewares/                # auth, validate, rate-limit, origin-check, error-handler, not-found, request-id
│   ├── modules/
│   │   ├── auth/                   # routes · controller · service · validator · token.service · cookies · serializer
│   │   ├── profile/                # … + completion.ts (pure scoring) + completion.service.ts
│   │   ├── lifestyle/              # questionnaire + preferences
│   │   ├── matching/               # scoring engine (pure): config · scoring · hard-constraints · similarity,
│   │   │                           # plus subjects.repository (DB loading, discovery prefilter) and matching.service
│   │   ├── discovery/              # GET /discovery, profile detail, like/pass, stats
│   │   ├── matches/                # list, detail, unmatch
│   │   ├── saved-profiles/
│   │   ├── blocks/
│   │   └── health/
│   ├── routes/index.ts             # /api/health, /api/v1/*
│   └── utils/                      # AppError, response helpers, jwt, password, phone, zod errors, pagination
├── tests/                          # auth / profile / lifestyle / scoring / discovery / matching-actions + helpers
├── postman/                        # Postman collection
├── .env.example · .env.test.example
└── vitest.config.ts
```

Routes, controllers, services and validators live per domain in `src/modules/<domain>/` (modular monolith). Models are shared in `src/models/` because associations span modules.

## Setup

```bash
# from the repository root
npm install
cp apps/api/.env.example apps/api/.env
```

Edit `apps/api/.env`. At minimum, set:

| Variable | Notes |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Your MySQL connection |
| `JWT_ACCESS_SECRET` | **Required**, ≥ 32 chars. `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `CORS_ORIGINS` | Frontend origin(s), comma-separated |

Full list:

| Variable | Default | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | `development` / `test` / `production` |
| `PORT` | `4000` | HTTP port |
| `CORS_ORIGINS` | `http://localhost:3000` | Allowed browser origins (CORS + refresh-cookie origin check) |
| `LOG_LEVEL` | `info` | pino level |
| `TRUST_PROXY` | `1` | Proxy hops in front of the API (correct client IP for rate limits) |
| `DB_*` | see `.env.example` | Connection, pool, SQL logging, TLS |
| `JWT_ACCESS_SECRET` | — | HS256 signing secret (required) |
| `ACCESS_TOKEN_TTL_SECONDS` | `900` | Access-token lifetime (60–3600) |
| `REFRESH_TOKEN_TTL_DAYS` | `30` | Refresh-session lifetime (1–90) |
| `BCRYPT_ROUNDS` | `12` | bcrypt cost (≥ 10 enforced in production) |
| `COOKIE_SECURE` | `true` in production | Secure flag on the refresh cookie |
| `COOKIE_SAMESITE` | `lax` | `none` (with Secure) when web and API are on different sites |
| `COOKIE_DOMAIN` | — | Optional cookie domain |
| `LOGIN_RATE_LIMIT_MAX` | `5` | Failed logins per IP + email per 15 min |
| `AUTH_RATE_LIMIT_MAX` | `50` | Requests to `/auth/*` per IP per 15 min |
| | `DISCOVERY_ACTION_RATE_LIMIT_MAX` | `300` | Like/pass, save-profile and block actions per user per 15 min |
| `CHAT_MESSAGE_RATE_LIMIT_MAX` | `60` | Chat messages allowed per user per 1 min |
| `DISCOVERY_CANDIDATE_POOL` | `500` | Max candidates scored per `GET /discovery` request (10–5000) |
| `SEED_USER_PASSWORD` | `DemoPass123` | Password of the demo accounts created by the seeder |

The process refuses to start if the environment is invalid and prints what's wrong.

## Database

**Requirements:** MySQL **8.0.17+** (the locality index is a multi-valued JSON index). The schema is built only by migrations; `sequelize.sync()` is never used.

```sql
-- as a MySQL admin
CREATE DATABASE roomiematch      CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE roomiematch_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;  -- for tests
CREATE USER 'roomiematch'@'localhost' IDENTIFIED BY 'choose-a-strong-password';
GRANT ALL PRIVILEGES ON roomiematch.*      TO 'roomiematch'@'localhost';
GRANT ALL PRIVILEGES ON roomiematch_test.* TO 'roomiematch'@'localhost';
```

### Migration commands (run in `apps/api`, or prefix with `npm run … -w apps/api` from the root)

| Command | What it does |
|---|---|
| `npm run db:migrate` | Apply all pending migrations |
| `npm run db:migrate:undo` | Revert the most recent migration |
| `npm run db:migrate:status` | List executed and pending migrations |
| `npm run db:reset` | Revert all, then re-apply all (**destroys data**; disabled in production) |
| `npm run db:migrate:prod` | Apply migrations from the compiled `dist/` (use as Render pre-deploy command) |

Applied migrations are recorded in `SequelizeMeta`.

### Seeder commands (development only)

| Command | What it does |
|---|---|
| `npm run db:seed` | Create 6 fictional users (`aanya.demo@example.com` … `arjun.demo@example.com`) with profiles, lifestyles and preferences |
| `npm run db:seed:undo` | Delete those demo users (child rows cascade) |

All demo accounts use `SEED_USER_PASSWORD` (default `DemoPass123`). Seeders are tracked in `SequelizeData` and refuse to run when `NODE_ENV=production`. The data is entirely fictional (`example.com` emails, no phone numbers).

### Tables

| Table | Purpose |
|---|---|
| `users` | Account: `public_id` (UUID exposed by the API), `full_name`, unique `email`, unique nullable `phone` (E.164), bcrypt `password_hash`, `role`, `account_status`, verification flags, soft delete |
| `user_profiles` | 1:1 profile: image, age, gender, occupation, company, bio, food preference, move-in date, room requirement, **budget_min / budget_max**, server-computed completion % |
| `user_locations` | 1:1: `city` slug, `preferred_localities` JSON array (multi-valued index), optional coordinates |
| `lifestyle_profiles` | 1:1 questionnaire answers (sleep/wake time, cleaning, smoking, drinking, work mode, guests, parties, noise, pets, privacy, temperature, hobbies) |
| `lifestyle_preferences` | What the user wants in a roommate: `preference_key`, JSON `preference_value`, `importance_level`, `is_non_negotiable`; unique per (user, key) |
| `refresh_tokens` | SHA-256 hashes of refresh tokens, grouped into session families for rotation and reuse detection |
| `user_likes` | Phase 3A. Latest LIKE/PASS decision per (`from_user_id`, `to_user_id`); unique pair, `CHECK` not self, index on incoming likes |
| `matches` | Phase 3A. Mutual match with a `public_id` UUID (the API's `matchId`), stored in canonical order (`user_one_id < user_two_id`, `CHECK`), unique pair, `compatibility_score_at_match`, `status` (`active` / `unmatched` / `blocked`), `ended_at`, `ended_by_user_id`. Never deleted |
| `user_saved_profiles` | Phase 3A. Bookmarks; unique (`user_id`, `saved_user_id`) |
| `user_blocks` | Phase 3A. Unique (`blocker_user_id`, `blocked_user_id`); respected in both directions everywhere |
| `user_profile_views` | Phase 3A. One row per (viewer, viewed) with `view_count`, so repeat views don't inflate counts |
| `conversations` | Phase 4A. One-to-one chat thread per mutual match (`uq_conversations_match_id`), `user_one_id < user_two_id` |
| `messages` | Phase 4A. Chat messages (`TEXT`/`SYSTEM`), `client_message_id` idempotency key, `is_read` / `read_at`, soft delete |
| `conversation_user_settings` | Phase 4A. Per-participant `last_read_message_id`, `muted`, and `hidden_at` (inbox hide without deleting shared history) |
| `user_notifications` | Phase 4A. Private in-app notifications (`NEW_MATCH`, `NEW_MESSAGE`, `CHAT_ACTIVITY`) |
| `user_reports` | Phase 4A. Safety reports (`INAPPROPRIATE_BEHAVIOUR`, `HARASSMENT`, `SPAM`, `FAKE_PROFILE`, `SCAM`, `OTHER`); reporter identity hidden |

**Money:** budgets are stored as **whole rupees per month** in `INT UNSIGNED` columns (`budget_min ≤ budget_max` is enforced by a CHECK constraint and by validation). Payment amounts in later phases will use integer paise in their own tables.

Full design and rationale: [`docs/DATABASE_DESIGN.md`](../../docs/DATABASE_DESIGN.md).

## Running

```bash
npm run dev            # tsx watch, loads .env — http://localhost:4000
npm run build          # compile to dist/
npm start              # node dist/server.js (loads .env if present)
npm run lint
npm run typecheck
```

From the repository root: `npm run dev:api`, `npm run build:api`.

```bash
curl http://localhost:4000/api/health
# {"success":true,"message":"RoomieMatch API is running","data":null}
```

## Testing

Tests hit a **real MySQL database**. The runner rebuilds the schema (all migrations down, then up) before the suite and clears data before each test.

```bash
cp .env.test.example .env.test   # point it at roomiematch_test
npm test                         # or: npm run test:watch
```

Safety: the suite refuses to start unless `DB_NAME` ends with `_test`. Test runs use bcrypt cost 4 and relaxed rate limits for speed.

**122 tests** in 6 files.

Phase 3A (76 tests):
- `scoring.test.ts`: every category rule and threshold, cross-midnight times, preference-vs-habit, importance scaling, symmetry, missing data, explanations, and every hard constraint (including the spec's smoking example both ways).
- `discovery.test.ts`: auth, incomplete profile, exclusions (self, liked/passed, blocked both ways, incomplete, suspended, deleted), budget, city and locality, non-negotiables both ways, query filters, sorting, pagination without duplicates, no data leaks, uniform 404s.
- `matching-actions.test.ts`: like/pass, idempotency, changing decisions, mutual matches, concurrent likes, matches API (IDOR, unmatch), saved profiles, blocks, stats and the rate limiter.

Phase 2A (46 tests): registration (success, duplicate email, duplicate phone, invalid data, injected role, malformed JSON), login (success, wrong password, unknown email, suspended account, missing fields), auth middleware (missing / malformed / expired / bad-signature / wrong-audience / `alg=none` / tampered tokens, suspended user), refresh rotation and reuse detection, logout, profile CRUD, budget and locality rules, unauthorised-update prevention, completion scoring, lifestyle questionnaire, and preferences (spec example, upsert, lists and ranges, invalid values, atomicity, per-user isolation).

## Authentication

```
            register / login
Client ───────────────────────────▶ API
   ◀── 200/201 { accessToken (15 min) }  +  Set-Cookie: rm_refresh (httpOnly, 30 days, path /api/v1/auth)

   API calls:  Authorization: Bearer <accessToken>

   access token expired (401 AUTH_TOKEN_EXPIRED)
   ── POST /api/v1/auth/refresh (cookie sent automatically, credentials: "include") ──▶
   ◀── new accessToken + rotated rm_refresh cookie

   POST /api/v1/auth/logout ──▶ refresh session revoked, cookie cleared
```

- **Access token:** JWT, HS256, 15 minutes. Claims: `sub` = user `id` (public UUID), `typ: "access"`, `iss: roomiematch-api`, `aud: roomiematch-app`. Send it as `Authorization: Bearer <token>`.
- **Refresh token:** 256-bit random opaque string, stored only as a SHA-256 hash. Delivered **only** as the `rm_refresh` httpOnly cookie, never in a JSON body. **Rotated on every refresh.** Reusing an already-rotated token revokes the whole session (all devices that came from that login), which protects against stolen tokens.
- **Middleware (`requireAuth`):** verifies signature, algorithm, issuer, audience and expiry, then confirms the account still exists and is `active`. The user ID used for every ownership check comes from the token, never from the request body.
- **Logout:** revokes the refresh session and clears the cookie. **Limitation:** access tokens are stateless and can't be revoked. One that's already issued stays valid until it expires (≤ 15 minutes), so discard it on the client. The logout response says this explicitly.
- **Brute force:** 5 failed logins per IP + email per 15 minutes → `429`. All `/auth` routes are limited to 50 requests per IP per 15 minutes.
- **CSRF:** the refresh cookie is scoped to `/api/v1/auth`, and `refresh`/`logout` reject browser requests whose `Origin` isn't in `CORS_ORIGINS`.

## Response format

**Success**

```json
{ "success": true, "message": "Profile updated successfully", "data": { } }
```

**Error**

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "budgetMin", "message": "budgetMin must be less than or equal to budgetMax" }],
  "code": "VALIDATION_ERROR",
  "requestId": "6f1c…"
}
```

`errors` is always an array (empty when not field-specific). `code` is stable; branch on it, not on `message`. `requestId` matches the `X-Request-Id` header and server logs.

| Status | Codes |
|---|---|
| 400 | `BAD_REQUEST` (malformed JSON) |
| 401 | `AUTH_TOKEN_MISSING`, `AUTH_TOKEN_INVALID`, `AUTH_TOKEN_EXPIRED`, `INVALID_CREDENTIALS`, `REFRESH_TOKEN_INVALID` |
| 403 | `ACCOUNT_SUSPENDED`, `ORIGIN_NOT_ALLOWED`, `PROFILE_INCOMPLETE` (discovery needs a 100% profile) |
| 404 | `NOT_FOUND` |
| 409 | `EMAIL_TAKEN`, `PHONE_TAKEN`, `CONFLICT`, `ALREADY_MATCHED` (like/pass on a pair that has a match) |
| 413 | `PAYLOAD_TOO_LARGE` (body > 100 kb) |
| 422 | `VALIDATION_ERROR` |
| 429 | `RATE_LIMITED` |
| 500 | `INTERNAL_ERROR` (details hidden in production) |
| 503 | `SERVICE_UNAVAILABLE` |

## Endpoints

Base URL: `http://localhost:4000/api`. 🔒 = requires `Authorization: Bearer <accessToken>`.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | | Liveness |
| GET | `/health/db` | | Database connectivity |
| POST | `/v1/auth/register` | | Create account |
| POST | `/v1/auth/login` | | Log in |
| POST | `/v1/auth/refresh` | cookie | Rotate refresh token, get a new access token |
| POST | `/v1/auth/logout` | cookie | Revoke the refresh session |
| GET | `/v1/auth/me` | 🔒 | Current user |
| POST | `/v1/profile` | 🔒 | Submit the full onboarding profile (create or update) |
| GET | `/v1/profile/me` | 🔒 | Get own profile |
| PUT | `/v1/profile/me` | 🔒 | Partially update own profile |
| GET | `/v1/profile/completion` | 🔒 | Completion %, completed and missing sections |
| POST | `/v1/lifestyle` | 🔒 | Create or replace the lifestyle questionnaire |
| GET | `/v1/lifestyle/me` | 🔒 | Get own lifestyle profile |
| PUT | `/v1/lifestyle/me` | 🔒 | Partially update the lifestyle profile |
| POST | `/v1/lifestyle/preferences` | 🔒 | Save (upsert) roommate preferences |
| GET | `/v1/lifestyle/preferences` | 🔒 | Get saved preferences |
| GET | `/v1/discovery` | 🔒 | Compatible roommates, scored and paginated |
| GET | `/v1/discovery/profiles/:userId` | 🔒 | One profile with compatibility (records a view) |
| POST | `/v1/discovery/action` | 🔒 | LIKE or PASS; creates a match when mutual |
| GET | `/v1/discovery/stats` | 🔒 | Likes received, matches, profiles viewed, saved |
| GET | `/v1/matches` | 🔒 | Your matches |
| GET | `/v1/matches/:matchId` | 🔒 | Match detail with compatibility breakdown |
| DELETE | `/v1/matches/:matchId` | 🔒 | Unmatch |
| POST | `/v1/saved-profiles/:userId` | 🔒 | Save a profile |
| GET | `/v1/saved-profiles` | 🔒 | Saved profiles |
| DELETE | `/v1/saved-profiles/:userId` | 🔒 | Remove a saved profile |
| POST | `/v1/blocks/:userId` | 🔒 | Block a user |
| GET | `/v1/blocks` | 🔒 | Users you blocked |
| DELETE | `/v1/blocks/:userId` | 🔒 | Unblock |

### `POST /v1/auth/register`

```json
{ "fullName": "Rahul Sharma", "email": "rahul@example.com", "phone": "9876543210", "password": "SecurePassword123" }
```

| Field | Rules |
|---|---|
| `fullName` | 2–100 chars, letters / spaces / `.'-` |
| `email` | valid email, ≤ 254 chars, stored lower-case, unique |
| `phone` | optional Indian mobile (`9876543210`, `+91 98765 43210`, `09876543210`), stored as `+919876543210`, unique |
| `password` | 8–72 bytes, at least one letter and one number |

**201**, sets the `rm_refresh` cookie:

```json
{
  "success": true,
  "message": "Account created successfully",
  "data": {
    "user": {
      "id": "3f6f0d1e-6a3b-4e55-9a0e-0c1b2d3e4f50",
      "fullName": "Rahul Sharma",
      "email": "rahul@example.com",
      "phone": "+919876543210",
      "role": "user",
      "accountStatus": "active",
      "isEmailVerified": false,
      "isPhoneVerified": false,
      "createdAt": "2026-11-30T11:30:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIs…",
    "tokenType": "Bearer",
    "expiresIn": 900
  }
}
```

**409** for a taken email or phone:

```json
{ "success": false, "message": "An account with this email already exists",
  "errors": [{ "field": "email", "message": "Email is already registered" }], "code": "EMAIL_TAKEN" }
```

### `POST /v1/auth/login`

```json
{ "email": "rahul@example.com", "password": "SecurePassword123" }
```

**200** has the same shape as register. Wrong email or wrong password → **401** `INVALID_CREDENTIALS` with the identical message `"Invalid email or password"`. Suspended account → **403**. Too many failures → **429**.

### `POST /v1/auth/refresh`

No body; needs the `rm_refresh` cookie. **200** has the same shape as login, plus a rotated cookie. Missing, expired, revoked or reused token → **401** `REFRESH_TOKEN_INVALID` (cookie cleared).

### `POST /v1/auth/logout`

```json
{
  "success": true,
  "message": "Logged out successfully",
  "data": {
    "sessionRevoked": true,
    "note": "The refresh session has been revoked. Any access token already issued remains valid until it expires (at most 15 minutes); discard it on the client."
  }
}
```

### `GET /v1/auth/me` 🔒

`{ "data": { "user": { …same as register… } } }`

### `POST /v1/profile` 🔒

The full onboarding submit. Required: `age`, `gender`, `occupation`, `foodPreference`, `roomRequirement`, `moveInDate`, `budgetMin`, `budgetMax`, `city`, `preferredLocalities`. Optional: `fullName`, `profileImage` (https URL), `companyName`, `bio`, `latitude`, `longitude`.

```json
{
  "age": 27,
  "gender": "male",
  "occupation": "Software Engineer",
  "companyName": "Example Corp",
  "bio": "Quiet weekdays, cooks on weekends.",
  "foodPreference": "vegetarian",
  "roomRequirement": "looking_for_room",
  "moveInDate": "2027-01-05",
  "budgetMin": 15000,
  "budgetMax": 20000,
  "city": "mumbai",
  "preferredLocalities": ["powai", "andheri"]
}
```

**200**:

```json
{
  "success": true,
  "message": "Profile saved successfully",
  "data": {
    "profile": {
      "userId": "3f6f0d1e-…",
      "fullName": "Rahul Sharma",
      "email": "rahul@example.com",
      "phone": "+919876543210",
      "profileImage": null,
      "age": 27,
      "gender": "male",
      "occupation": "Software Engineer",
      "companyName": "Example Corp",
      "bio": "Quiet weekdays, cooks on weekends.",
      "foodPreference": "vegetarian",
      "roomRequirement": "looking_for_room",
      "moveInDate": "2027-01-05",
      "budgetMin": 15000,
      "budgetMax": 20000,
      "currency": "INR",
      "city": "mumbai",
      "preferredLocalities": ["powai", "andheri"],
      "latitude": null,
      "longitude": null,
      "profileCompletionPercentage": 55,
      "updatedAt": "2026-11-30T11:31:00.000Z"
    }
  }
}
```

Rules:
- `age` must be 18–99.
- `moveInDate` must be `YYYY-MM-DD`, between today and one year ahead.
- Budget is whole rupees (₹1,000–₹5,00,000) with `budgetMin ≤ budgetMax`.
- `preferredLocalities` takes 1–10 unique slugs supported for the `city`.

### `GET /v1/profile/me` 🔒

Returns `{ profile }` in the shape above. Every account has a profile row from registration; unset fields are `null`.

### `PUT /v1/profile/me` 🔒

Partial update; send any subset of the POST fields, at least one.
- Optional text fields can be cleared with `null`.
- Changing `city` requires sending `preferredLocalities` too.
- Budget ordering is checked against the stored values.

```json
{ "bio": "Updated bio", "budgetMax": 25000 }
```

### `GET /v1/profile/completion` 🔒

```json
{
  "success": true,
  "message": "Profile completion calculated",
  "data": {
    "completionPercentage": 90,
    "completedSections": ["basic_profile", "budget", "location", "lifestyle"],
    "missingSections": ["preferences"],
    "sections": [
      { "key": "basic_profile", "label": "Basic profile", "weight": 25, "completed": true, "missingFields": [] },
      { "key": "budget", "label": "Monthly budget", "weight": 15, "completed": true, "missingFields": [] },
      { "key": "location", "label": "Preferred location", "weight": 15, "completed": true, "missingFields": [] },
      { "key": "lifestyle", "label": "Lifestyle questionnaire", "weight": 35, "completed": true, "missingFields": [] },
      { "key": "preferences", "label": "Roommate preferences", "weight": 10, "completed": false, "missingFields": ["preferences"] }
    ]
  }
}
```

| Section | Weight | Complete when |
|---|---|---|
| `basic_profile` | 25 | age, gender, occupation, foodPreference, roomRequirement, moveInDate |
| `budget` | 15 | budgetMin and budgetMax |
| `location` | 15 | city and ≥ 1 preferred locality |
| `lifestyle` | 35 | the 11 core questionnaire answers |
| `preferences` | 10 | ≥ 3 saved roommate preferences |

The percentage is recomputed on the server after every profile, lifestyle or preference write and stored in `user_profiles.profile_completion_percentage`. Clients can't set it; sending it is a 422.

### `POST /v1/lifestyle` 🔒

All 11 core fields are required; `temperaturePreference` and `hobbies` are optional. Creates the questionnaire (**201**) or replaces every answer (**200**), so omitted optional fields are cleared.

```json
{
  "sleepTime": "23:00",
  "wakeUpTime": "07:00",
  "cleaningFrequency": "daily",
  "smokingHabit": "never",
  "drinkingHabit": "occasionally",
  "workMode": "hybrid",
  "guestFrequency": "occasionally",
  "partyFrequency": "rarely",
  "noisePreference": "quiet",
  "petPreference": "love_pets",
  "privacyPreference": "balanced",
  "temperaturePreference": "moderate",
  "hobbies": ["running", "music"]
}
```

**201**: `{ "data": { "lifestyle": { …same fields…, "updatedAt": "…" } } }`. Times are 24-hour `HH:mm`. Hobbies are trimmed, lower-cased and de-duplicated (max 15, each ≤ 30 chars).

### `GET /v1/lifestyle/me` 🔒 · `PUT /v1/lifestyle/me` 🔒

GET returns `{ lifestyle }` (**404** until POSTed). PUT takes any subset of the fields above (**404** if the questionnaire doesn't exist yet).

### `POST /v1/lifestyle/preferences` 🔒

Upserts each preference by `preferenceKey` in one transaction. Keys you don't send are left unchanged. If any item is invalid, nothing is saved.

```json
{
  "preferences": [
    { "preferenceKey": "sleep_time", "preferenceValue": "23:00", "importanceLevel": "very_important", "isNonNegotiable": true },
    { "preferenceKey": "cleaning_frequency", "preferenceValue": "daily", "importanceLevel": "important", "isNonNegotiable": false },
    { "preferenceKey": "food_preference", "preferenceValue": ["vegetarian", "vegan"] },
    { "preferenceKey": "roommate_age_range", "preferenceValue": { "min": 22, "max": 30 } }
  ]
}
```

- `importanceLevel`: `flexible` | `important` (default) | `very_important`.
- `isNonNegotiable`: boolean, default `false`. In Phase 3 matching, non-negotiables act as hard filters.
- `preferenceValue` shape depends on the key:

| Key | Value |
|---|---|
| `sleep_time`, `wakeup_time` | `"HH:mm"` |
| `cleaning_frequency`, `smoking_habit`, `drinking_habit`, `work_mode`, `guest_frequency`, `party_frequency`, `noise_preference`, `pet_preference`, `privacy_preference`, `temperature_preference`, `food_preference` | one allowed value, or an array of acceptable values |
| `roommate_gender` | `"female"`, `"male"`, `"any"`, or an array |
| `roommate_age_range` | `{ "min": 18–99, "max": 18–99 }` with `min ≤ max` |

**200**: `{ "data": { "preferences": [ { "preferenceKey", "preferenceValue", "importanceLevel", "isNonNegotiable", "updatedAt" } ] } }`, returned in questionnaire order.

### `GET /v1/lifestyle/preferences` 🔒

`{ "data": { "preferences": [ … ] } }` (empty array if none).

## Discovery & matching (Phase 3A)

How scores are computed: [`docs/MATCHING.md`](../../docs/MATCHING.md).

### Ground rules

- **Users are addressed by their public UUID** (`user.id` / `userId`), never by an internal numeric id. That's why `targetUserId` is a UUID rather than the `25` in the spec example; numeric ids are rejected with 422.
- **Scores are only computed on the server.** No endpoint accepts a score; unknown body fields are rejected.
- **Discovery needs a 100% complete profile** (profile, location, budget, lifestyle, 3+ preferences). Otherwise you get `403 PROFILE_INCOMPLETE`.
- **"Not available" is always the same 404** (`"This profile is not available"`). It covers an unknown id, a suspended, deleted or incomplete user, a block in either direction, and a pair that fails a hard constraint. The response can't be used to probe accounts.
- **Other users appear only as a profile card:**
  - `userId`, `displayName` ("Aanya S."), photo, age, gender, occupation, bio, food, room requirement, move-in date, budget, city, localities, lifestyle answers, hobbies.
  - `companyName` is added only after a mutual match.
  - **Never included:** email, phone, internal ids, verification flags, last login, or that user's roommate preferences.

### `GET /v1/discovery` 🔒

```
GET /api/v1/discovery?page=1&limit=10&city=Mumbai&minCompatibility=70
```

**Who appears.** Candidates go through two stages:
1. **SQL prefilter:**
   - active, not deleted, 100% complete;
   - same city, at least one shared preferred locality, overlapping budget;
   - not liked or passed by you, no block either way, no existing match.
2. **Code:** every hard constraint is checked in both directions on fresh data (no cache), then the pair is scored.

Results are sorted, and ties are broken by `userId`, so pages are deterministic.

| Query | Format | Notes |
|---|---|---|
| `page`, `limit` | integers | `page` ≥ 1; `limit` 1–50, default 10 |
| `city` | `mumbai` or `Mumbai` | Location is mandatory, so a city other than yours returns nothing. An unsupported city returns 422. |
| `locality` | slug, e.g. `powai` | Candidate must list it |
| `minBudget`, `maxBudget` | rupees | Candidate's range must overlap this one |
| `minCompatibility`, `maxCompatibility` | 0–100 | Applied to the computed score |
| `sleepTime` | `early` · `regular` · `late` | Bedtime 20:00–22:59 · 23:00–00:59 · 01:00–04:59 |
| `smokingHabit`, `drinkingHabit`, `workMode`, `petPreference` | comma-separated values | e.g. `smokingHabit=never,outside_only` |
| `sortBy` | `compatibility` (default) · `newest` · `moveInDate` | |

**200**

```json
{
  "success": true,
  "message": "Discovery profiles fetched successfully",
  "data": {
    "profiles": [
      {
        "userId": "8b0c…",
        "displayName": "Rohan D.",
        "profileImage": null,
        "age": 28,
        "gender": "male",
        "occupation": "Software Engineer",
        "bio": "Hybrid worker, weekend cook, occasional gamer.",
        "foodPreference": "non_vegetarian",
        "roomRequirement": "either",
        "moveInDate": "2027-01-15",
        "budgetMin": 15000, "budgetMax": 20000, "currency": "INR",
        "city": "mumbai", "preferredLocalities": ["andheri", "goregaon"],
        "lifestyle": { "sleepTime": "01:00", "wakeUpTime": "09:00", "cleaningFrequency": "weekly", "smokingHabit": "never", "…": "…", "hobbies": ["gaming", "cooking"] },
        "compatibility": {
          "compatibilityScore": 88,
          "breakdown": { "sleep": 87, "cleaning": 75, "budget": 80, "smokingDrinking": 100, "guestsParties": 100, "workRoutine": 100, "food": 100, "pets": 100, "hobbies": 50 },
          "strengths": ["Compatible smoking and drinking habits", "Similar expectations about guests, parties and noise", "Compatible work routines"],
          "potentialConflicts": ["Few shared interests", "Doesn't fully match your cleaning preference"],
          "explanation": "You share similar smoking & drinking and social habits.",
          "missingCategories": []
        }
      }
    ],
    "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
  }
}
```

A `breakdown` value is `null` when either user hasn't answered that part; that category then counts as a neutral 50 and is listed in `missingCategories`.

### `GET /v1/discovery/profiles/:userId` 🔒

Returns one profile card with compatibility, plus your state with that person:

```json
{ "data": { "profile": { "…": "…" }, "myAction": "LIKE", "isSaved": false, "matchId": null } }
```

- Records a profile view. Each (viewer, viewed) pair is counted once, so repeat views don't inflate the count.
- Returns 404 if the profile isn't available to you.

### `POST /v1/discovery/action` 🔒

```json
{ "targetUserId": "8b0c…", "action": "LIKE" }
```

`action` is `LIKE` or `PASS` (case-insensitive). **200**:

```json
{ "success": true, "message": "It's a match!",
  "data": { "action": "LIKE", "isMatch": true, "match": { "matchId": "3f9a…", "compatibilityScore": 88, "matchedAt": "2026-12-02T02:59:33.000Z" } } }
```

Otherwise `message` is `"Profile liked"` / `"Profile passed"`, `isMatch` is false and `match` is null.

**Rules:**
- Repeating the same action is idempotent: there's one row per pair.
- PASS → LIKE ("undo" or a change of mind) and LIKE → PASS are allowed until the pair matches.
- When both users have liked each other, a match is created with a server-computed snapshot score.
- After a match exists, in any status, further actions return `409 ALREADY_MATCHED`. Unmatched pairs can't rematch.

**Errors:**
- `422`: acting on yourself, or a bad body.
- `404`: target not available.
- `429`: more than `DISCOVERY_ACTION_RATE_LIMIT_MAX` actions per user per 15 minutes.

**Concurrency:**
- The action runs in one transaction that locks both users' rows (`SELECT … FOR UPDATE`, lower id first). Two simultaneous LIKEs on the same pair, in either direction, are therefore serialised: the second always sees the first, and exactly one match is created.
- The unique key `matches(user_one_id, user_two_id)` is the final backstop.
- Tests fire concurrent mutual likes 5 times and assert exactly one match each time.

### `GET /v1/discovery/stats` 🔒

```json
{ "data": { "totalLikesReceived": 2, "totalMatches": 1, "totalProfilesViewed": 1, "totalSavedProfiles": 1 } }
```

Counts only. Each field is defined as:

| Field | Counts |
|---|---|
| `totalLikesReceived` | Current LIKEs from active users you haven't blocked (and who haven't blocked you) |
| `totalMatches` | Your active matches |
| `totalProfilesViewed` | Distinct profiles **you** opened |
| `totalSavedProfiles` | Your saved profiles that are still visible |

### Matches 🔒

**Status strategy:**

| Status | Meaning | Visible |
|---|---|---|
| `active` | Both users liked each other | `GET /matches` (default) |
| `unmatched` | One user ended it: `ended_at` / `ended_by_user_id` set | `GET /matches?status=all` |
| `blocked` | One user blocked the other | Hidden from both (404) |

- Match rows are **never deleted**, so chat and meeting rows that will reference them in later phases are never lost.
- `matchId` is the match's public UUID; the internal numeric id is never exposed.
- `GET /v1/matches?page=1&limit=10&status=active|all` returns `{ matches: [{ matchId, status, compatibilityScoreAtMatch, matchedAt, endedAt, endedByMe, user }], pagination }`.
- `GET /v1/matches/:matchId` returns the same fields plus `compatibility`, the **current** full breakdown. `compatibilityScoreAtMatch` keeps the snapshot.
- `DELETE /v1/matches/:matchId` sets the status to `unmatched`. It's idempotent: a second call returns the current state.
- Matches you're not part of, and blocked matches, return `404` (no IDOR).

### Saved profiles 🔒

- `POST /v1/saved-profiles/:userId`: **201** when saved, **200** when it was already saved. The profile must be available to you (otherwise 404); saving yourself returns 422.
- `GET /v1/saved-profiles?page&limit` returns `{ profiles: [{ savedAt, user }], pagination }`. Users who were blocked (either way), deactivated or became incomplete are left out.
- `DELETE /v1/saved-profiles/:userId`: **200**, or 404 if it wasn't saved.

### Blocks 🔒

- `POST /v1/blocks/:userId`: **201**, or 200 if already blocked. In one transaction it:
  - records the block;
  - sets any match between the two users to `blocked`;
  - deletes saved-profile rows in both directions.

  Both users then disappear from each other's discovery, profile views, saved lists, matches and stats.
- `GET /v1/blocks` returns `{ blocks: [{ userId, displayName, blockedAt }] }`.
- `DELETE /v1/blocks/:userId`: **200**, or 404 if not blocked. Unblocking doesn't revive an ended match.


## Reference values

| Field | Allowed values |
|---|---|
| `gender` | `female`, `male`, `non_binary`, `prefer_not_to_say` |
| `foodPreference` | `vegetarian`, `eggetarian`, `non_vegetarian`, `vegan`, `jain`, `no_preference` |
| `roomRequirement` | `looking_for_room`, `have_room`, `either` |
| `cleaningFrequency` | `daily`, `every_few_days`, `weekly`, `rarely` |
| `smokingHabit` | `never`, `outside_only`, `occasionally`, `regularly` |
| `drinkingHabit` | `never`, `occasionally`, `socially`, `regularly` |
| `workMode` | `office`, `hybrid`, `remote`, `night_shift`, `student`, `irregular` |
| `guestFrequency` / `partyFrequency` | `never`, `rarely`, `occasionally`, `often` |
| `noisePreference` | `quiet`, `moderate`, `lively` |
| `petPreference` | `have_pets`, `love_pets`, `ok_with_pets`, `no_pets`, `allergic` |
| `privacyPreference` | `very_private`, `balanced`, `social` |
| `temperaturePreference` | `cool`, `moderate`, `warm`, `no_preference` |
| `city` | `mumbai` |
| `preferredLocalities` (mumbai) | `andheri`, `powai`, `bandra`, `thane`, `navi-mumbai`, `goregaon`, `malad`, `vile-parle`, `santacruz`, `khar`, `juhu`, `ghatkopar`, `chembur`, `kurla`, `bkc`, `lower-parel`, `worli`, `dadar`, `vashi`, `kharghar` |

Source of truth: `src/constants/lifestyle.ts` and `src/config/locations.ts`.

## Postman collection

Import [`postman/RoomieMatch.postman_collection.json`](postman/RoomieMatch.postman_collection.json).
- Set the `baseUrl` variable (default `http://localhost:4000/api`).
- Register or Login saves `accessToken` automatically, and every protected request uses it.
- Postman keeps the `rm_refresh` cookie, so Refresh and Logout work as they would in a browser.
- **Phase 3A folders:** Discovery, Matches, Saved profiles and Blocks.
  - "Discover roommates" stores the first result's id in `targetUserId`.
  - "Like" and "List matches" store `matchId`.
  - The other requests reuse both variables.

## Notes for frontend developers

1. **Keep the access token in memory** (e.g. React state or context), not in `localStorage`. On page load, call `POST /api/v1/auth/refresh` with `credentials: "include"` to restore the session from the httpOnly cookie.
2. **All auth calls need `credentials: "include"`** (fetch) or `withCredentials: true` (axios), so the browser sends and stores the `rm_refresh` cookie.
3. **On `401 AUTH_TOKEN_EXPIRED`**, call `/auth/refresh` once, then retry the original request. Share a single in-flight refresh promise across concurrent requests. Refresh tokens rotate, and two parallel refreshes with the same cookie look like token reuse and end the session.
4. **On logout**, call `/auth/logout` and drop the in-memory access token.
5. **Identify users by `user.id`** (a UUID). Never send `userId` in bodies; the API derives it from the token and rejects unknown fields.
6. **Show field errors** from `errors[].field`. Nested paths use dots, e.g. `preferences.1.preferenceValue`.
7. **Onboarding order:** `POST /profile` → `POST /lifestyle` → `POST /lifestyle/preferences`. Use `GET /profile/completion` to drive the progress bar and "what's missing" prompts.
8. **Option lists:** use the values in [Reference values](#reference-values). Labels are the frontend's choice.
9. **Discovery (Phase 3A):**
   - Show a "finish your profile" prompt on `403 PROFILE_INCOMPLETE`.
   - After each LIKE/PASS, drop the card locally and re-request **page 1** when the deck runs low. Acted-on profiles leave the result set, so page offsets shift.
   - Show a match screen when `isMatch` is true.
   - Use `compatibility.explanation`, `strengths` and `potentialConflicts` as-is; they're written for the viewer.
10. **Cross-site deployment:** when the web app and the API are on different sites (Vercel + Render), the API needs `COOKIE_SAMESITE=none`, `COOKIE_SECURE=true`, and `CORS_ORIGINS` set to the exact frontend origin.

## Known limitations

- Access tokens can't be revoked before they expire (≤ 15 min); logout revokes the refresh session only.
- Rate limits use an in-memory store, which is correct for one instance. Move to Redis before scaling horizontally.
- Email and phone are not verified yet (`isEmailVerified` / `isPhoneVerified` stay `false`). There's no password reset flow yet.
- Profile images are URLs only; uploads (S3/Cloudinary) come later.

## Phase 4A: Chat, Socket.IO, Notifications & Safety

### Conversation & Message REST Endpoints
All endpoints require `Authorization: Bearer <accessToken>`.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/v1/chat/conversations` | List user's active (unhidden, unblocked) conversations with `otherParticipant`, `lastMessage`, `unreadCount`, and `totalUnreadCount`. Does **not** mark messages as read. |
| `GET` | `/api/v1/chat/unread-count` | Get `totalUnreadCount` across all active conversations. |
| `GET` | `/api/v1/chat/conversations/:conversationId` | Get conversation details after verifying participant & non-blocked status. |
| `GET` | `/api/v1/chat/conversations/:conversationId/messages` | Paginated message history (`cursor` or `page`/`limit`), returned in chronological order. |
| `POST` | `/api/v1/chat/conversations/:conversationId/messages` | Send a text message (`{ message, clientMessageId? }`). Rate-limited (`CHAT_MESSAGE_RATE_LIMIT_MAX` / min). Rejects unmatched (`403 CONVERSATION_READ_ONLY`) or blocked (`404`) pairs. |
| `POST` | `/api/v1/chat/conversations/:conversationId/read` | Mark all unread messages from the other participant as read and update `lastReadMessageId`. |
| `DELETE` | `/api/v1/chat/conversations/:conversationId` | Hide conversation from requester's inbox (`hidden_at`) without deleting shared history. Reappears if a new message arrives. |

### Notifications Endpoints
| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/v1/notifications` | List private notifications (`page`, `limit`, `unreadOnly`). |
| `GET` | `/api/v1/notifications/unread-count` | Get unread notification count. |
| `PATCH` | `/api/v1/notifications/:notificationId/read` | Mark one notification as read. |
| `PATCH` | `/api/v1/notifications/read-all` | Mark all unread notifications as read. |

### Safety Endpoints (`/api/v1/users`)
| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/v1/users/:userId/block` | Block a user (idempotent, sets any match to `blocked`, hides both users from discovery & chat). |
| `DELETE` | `/api/v1/users/:userId/block` | Unblock a user (ended match stays ended). |
| `GET` | `/api/v1/users/blocked` | List users blocked by the requester. |
| `POST` | `/api/v1/users/:userId/report` | Report a user (`reason`: `INAPPROPRIATE_BEHAVIOUR`, `HARASSMENT`, `SPAM`, `FAKE_PROFILE`, `SCAM`, `OTHER`, `description`: 10–2000 chars). Reporter identity is never exposed. |

### Socket.IO Events
Connect with JWT in `handshake.auth.token` (or `Authorization: Bearer <token>` header). Unauthenticated, expired, or suspended connections are rejected.

- **Client → Server:**
  - `conversation:join` `{ conversationId }` — verifies participant & non-blocked status before joining room.
  - `conversation:leave` `{ conversationId }` — leaves room and stops any active typing indicator.
  - `message:send` `{ conversationId, message, clientMessageId? }` — rate-limited, persists to MySQL first, emits `message:sent` to sender and `message:new` / `conversation:updated` / `notification:new`.
  - `message:read` `{ conversationId }` — marks unread messages read and emits `message:read` + `conversation:updated`.
  - `typing:start` `{ conversationId }` — broadcasts to the other participant only (not saved in MySQL).
  - `typing:stop` `{ conversationId }` — broadcasts to the other participant only; auto-emitted on `disconnect`.
- **Server → Client:** `message:new`, `message:sent`, `message:read`, `typing:start`, `typing:stop`, `notification:new`, `conversation:updated`.

## Phase 5A: Trust, Safety, Verification & Admin Moderation

### Email Verification
- `POST /api/v1/auth/send-verification-email` (Bearer, rate-limited) — hashes a 32-byte token (`email_verification_tokens`) and sends via free-tier SMTP (`nodemailer`), or logs in `NODE_ENV=development` only when `SMTP_HOST` is unset. Never returns tokens in API responses.
- `POST /api/v1/auth/verify-email` (`{ token }`) — marks token used and sets `isEmailVerified = true`.
- `GET /api/v1/auth/email-verification-status` (Bearer)

### Identity Verification (Optional, Private Storage)
Documents are stored privately in `VERIFICATION_STORAGE_DIR` (never publicly served, never returned in profile responses). Supported types: `PASSPORT`, `DRIVING_LICENCE`, `VOTER_ID`, `COLLEGE_OR_WORK_ID` (JPG/PNG/PDF up to `VERIFICATION_MAX_FILE_MB` MB, validated by extension, MIME, and magic bytes).
- `POST /api/v1/verification/submit` (Bearer, `multipart/form-data` with `document` + `documentType`)
- `GET /api/v1/verification/me` (Bearer)
- `POST /api/v1/verification/resubmit` (Bearer, allowed after `REJECTED` or `RESUBMISSION_REQUIRED`)

### Safety Guidelines
- `GET /api/v1/safety/guidelines` (public)

### Admin Setup & Moderation (`/api/v1/admin/*`, `admin` or `super_admin`)
Create the initial super admin via environment variables (never hardcoded):
```bash
ADMIN_EMAIL=admin@yourdomain.com ADMIN_PASSWORD="StrongPassword123!" npm run admin:create -w apps/api
```
All admin actions are recorded in `admin_audit_logs`:
- `GET /api/v1/admin/verifications`, `GET /api/v1/admin/verifications/:verificationId`, `GET /api/v1/admin/verifications/:verificationId/document`, `PATCH /api/v1/admin/verifications/:verificationId/review`
- `GET /api/v1/admin/reports`, `GET /api/v1/admin/reports/:reportId`, `PATCH /api/v1/admin/reports/:reportId/status`
- `GET /api/v1/admin/users`, `GET /api/v1/admin/users/:userId`, `PATCH /api/v1/admin/users/:userId/status`
- `GET /api/v1/admin/audit-logs`

## Phase 6A: Property & Room Listings, Saved Listings & Moderation

### Listings & Images
- `GET /api/v1/listings/amenities` (public active amenities)
- `GET /api/v1/listings` (public search: pagination, `sortBy`, `city`, `locality`, `minRent`, `maxRent`, `listingType`, `propertyType`, `furnishingStatus`, `occupancyType`, `availableFrom`, `amenities`; returns only `APPROVED` + `AVAILABLE` listings)
- `GET /api/v1/listings/my-listings` (Bearer, owner's listings with moderation status)
- `GET /api/v1/listings/:listingId` (public for `APPROVED`+`AVAILABLE`, or owner/admin)
- `POST /api/v1/listings`, `PUT /api/v1/listings/:listingId`, `DELETE /api/v1/listings/:listingId` (soft delete)
- `POST /api/v1/listings/:listingId/images`, `DELETE /api/v1/listings/:listingId/images/:imageId`, `PATCH /api/v1/listings/:listingId/images/reorder` (local disk in `LISTING_STORAGE_DIR` or optional `CLOUDINARY_URL`)
- `POST /api/v1/listings/:listingId/report` (Bearer, duplicate prevention)
- `POST /api/v1/listings/:listingId/enquire` (Bearer, reuses mutual-match `conversationId` if matched, otherwise creates a `listing_enquiries` record and notifies owner)

### Saved Listings
- `GET /api/v1/saved-listings`, `POST /api/v1/saved-listings/:listingId`, `DELETE /api/v1/saved-listings/:listingId`

### Admin Listing Moderation
- `GET /api/v1/admin/listings`, `GET /api/v1/admin/listings/:listingId`, `PATCH /api/v1/admin/listings/:listingId/moderation` (`APPROVE`, `REJECT`, `SUSPEND`)
- `GET /api/v1/admin/listing-reports`, `PATCH /api/v1/admin/listing-reports/:reportId/status`
- `POST /api/v1/admin/amenities`, `PATCH /api/v1/admin/amenities/:amenityId`
- `age` is stored as a number and doesn't advance on its own. Consider collecting date of birth before launch.
- **Discovery is computed per request.** There's no Redis, so nothing is cached. Each request scores at most `DISCOVERY_CANDIDATE_POOL` (default 500) prefiltered candidates, newest accounts first. That's fine at launch scale; see `docs/MATCHING.md` for the Redis plan.
- **Offset pagination** (per the Phase 3A spec) can shift after likes/passes; swipe clients should re-request page 1.
- **Temperature preference isn't scored.** It's only enforced when marked non-negotiable.
- **Unmatched pairs can't rematch,** and there's no "who liked me" list yet; only the count is exposed.
- **Reporting and moderation** aren't built yet; blocking is the only safety control in this phase.

## Phase 7A: Advanced Matching, Smart Recommendations & Assisted Matching

### Centralized Compatibility Weights (`src/modules/matching/matching.config.js`)
- `sleep`: 15%, `cleaning`: 12%, `budget`: 15%, `location`: 12%, `smokingDrinking`: 12%, `guestsParties`: 8%, `workRoutine`: 8%, `moveIn`: 7%, `food`: 4%, `pets`: 3%, `privacy`: 3%, `hobbies`: 1% (Total: 100%).
- Missing lifestyle, location, or move-in data is explicitly marked as `UNKNOWN` / `missingCategories` and scored neutrally (`MISSING_DATA_SCORE = 50`).
- Non-negotiable conflicts (`hardConflicts.length > 0`) always mark `isEligible: false` and cannot be overridden by high category scores or feedback.

### Recommendations & Feedback
- `GET /api/v1/recommendations` — Ranked, paginated smart recommendations with server-side filters (`minCompatibility`, `city`, `locality`, `minBudget`, `maxBudget`, `moveInDate`, `sleepTime`, `smokingHabit`, `drinkingHabit`, `workMode`, `petPreference`), excluding blocked and passed profiles.
- `GET /api/v1/recommendations/:userId/compatibility` — Detailed directional + mutual compatibility breakdown (`locationCompatibility`, `budgetCompatibility`, `moveInCompatibility`, `hardConflicts`, `isEligible`, `strengths`, `potentialConflicts`, `explanation`).
- `POST /api/v1/recommendations/feedback` — Upserts `RELEVANT`, `NOT_RELEVANT`, `INTERESTED`, or `NOT_INTERESTED` in `recommendation_feedback` without duplicates.

### Assisted Matching
- `POST /api/v1/assisted-matching/requests` — Submit an assisted matching request.
- `GET /api/v1/assisted-matching/requests/me` — View own requests and admin suggestions.
- `POST /api/v1/assisted-matching/requests/:requestId/respond` — Accept or decline a suggestion (`ACCEPTED` / `DECLINED`). Never auto-creates a `Match`; both users must confirm via `POST /api/v1/discovery/action`.
- Admin endpoints: `GET /api/v1/admin/assisted-matching/requests`, `GET /api/v1/admin/assisted-matching/requests/:requestId`, `PATCH /api/v1/admin/assisted-matching/requests/:requestId`.

## Phase 8A: Membership & Feature Entitlements

### Plan & Entitlement Structure
- **Tables:** `membership_plans`, `membership_subscriptions`, `plan_entitlements`, `membership_usage`, `membership_audit_logs`.
- **Feature Codes (`src/constants/membership.js`):** `ADVANCED_DISCOVERY_FILTERS`, `ENHANCED_COMPATIBILITY_INSIGHTS`, `PROFILE_VISIBILITY_BOOST`, `FEATURED_PROPERTY_LISTING`, `ASSISTED_MATCHING_PRIORITY`, `MEMBERSHIP_INSIGHTS`.
- **Default Behavior:** New users and users with expired/cancelled/revoked subscriptions automatically fall back to the `FREE` plan. Core discovery, mutual-match chat, compatibility eligibility, hard-conflict checks, safety, blocking, reporting, and verification remain free.
- **No Live Payments:** Live payment gateways are intentionally excluded in Phase 8A. Admins can configure plan pricing/entitlements and manually grant or revoke memberships (`source: "ADMIN"`), which are never represented as payment-provider purchases.

### User Endpoints
- `GET /api/v1/membership/plans` — Public active plans and entitlements.
- `GET /api/v1/membership/me` — Current effective plan, subscription status, dates, and entitlements.
- `GET /api/v1/membership/entitlements` — Effective feature access for the authenticated user.
- `GET /api/v1/membership/usage` — Current period usage for limited features.
- `POST /api/v1/membership/cancel` — Cancels active non-free subscription while preserving history.

### Admin Endpoints (`admin` / `super_admin`)
- `GET /api/v1/admin/membership/plans`, `POST /api/v1/admin/membership/plans`, `GET /api/v1/admin/membership/plans/:planId`, `PUT /api/v1/admin/membership/plans/:planId`, `PATCH /api/v1/admin/membership/plans/:planId/status`, `PUT /api/v1/admin/membership/plans/:planId/entitlements`
- `GET /api/v1/admin/membership/subscriptions`, `GET /api/v1/admin/membership/subscriptions/:subscriptionId`, `POST /api/v1/admin/membership/users/:userId/assign`, `PATCH /api/v1/admin/membership/subscriptions/:subscriptionId/revoke`
- `POST /api/v1/admin/membership/expire` — Idempotently marks overdue `ACTIVE` subscriptions as `EXPIRED`.

## Phase 8C: Upstash Redis REST Integration (Free-Tier Optimized)

- **SDK:** `@upstash/redis` (HTTP REST client, no TCP socket pool required).
- **Environment Variables:**
  - `UPSTASH_REDIS_REST_URL` — Upstash REST endpoint URL (private).
  - `UPSTASH_REDIS_REST_TOKEN` — Upstash REST token (private).
  - `REDIS_ENABLED` — `"true"` or `"false"` (default `"false"`). When `"false"` or unconfigured, all requests fall back cleanly to MySQL.
  - `REDIS_KEY_PREFIX` — Key prefix (default `"roomiematch:"`).
- **Cached Data:**
  - `roomiematch:membership:plans:active` (TTL: 300s / 5 minutes) — caches `GET /api/v1/membership/plans` and invalidates automatically when an admin creates, updates, toggles status on, or updates entitlements for a plan.
- **Health Check:** `GET /api/health/db` includes `{ redis: { enabled, ok, latencyMs } }`.
