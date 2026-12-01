# RoomieMatch API

Express 5 + TypeScript + Sequelize 6 + MySQL 8 backend for RoomieMatch.

**Phase 2A scope:** registration, login, JWT authentication with refresh-token rotation, profile management, lifestyle questionnaire, roommate preferences and profile-completion tracking. Matching, chat, verification and payments come in later phases.

- [Stack & structure](#stack--structure)
- [Setup](#setup) · [Database](#database) · [Running](#running) · [Testing](#testing)
- [Authentication](#authentication) · [Response format](#response-format)
- [Endpoints](#endpoints) · [Reference values](#reference-values)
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
│   ├── models/                     # User, UserProfile, UserLocation, LifestyleProfile, LifestylePreference, RefreshToken
│   ├── middlewares/                # auth, validate, rate-limit, origin-check, error-handler, not-found, request-id
│   ├── modules/
│   │   ├── auth/                   # routes · controller · service · validator · token.service · cookies · serializer
│   │   ├── profile/                # … + completion.ts (pure scoring) + completion.service.ts
│   │   ├── lifestyle/              # questionnaire + preferences
│   │   └── health/
│   ├── routes/index.ts             # /api/health, /api/v1/*
│   └── utils/                      # AppError, response helpers, jwt, password, phone, zod errors
├── tests/                          # auth / profile / lifestyle suites + helpers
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

Coverage (46 tests): registration (success, duplicate email, duplicate phone, invalid data, injected role, malformed JSON), login (success, wrong password, unknown email, suspended account, missing fields), auth middleware (missing / malformed / expired / bad-signature / wrong-audience / `alg=none` / tampered tokens, suspended user), refresh rotation and reuse detection, logout, profile CRUD, budget and locality rules, unauthorised-update prevention, completion scoring, lifestyle questionnaire, and preferences (spec example, upsert, lists and ranges, invalid values, atomicity, per-user isolation).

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
| 403 | `ACCOUNT_SUSPENDED`, `ORIGIN_NOT_ALLOWED` |
| 404 | `NOT_FOUND` |
| 409 | `EMAIL_TAKEN`, `PHONE_TAKEN`, `CONFLICT` |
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

## Notes for frontend developers

1. **Keep the access token in memory** (e.g. React state or context), not in `localStorage`. On page load, call `POST /api/v1/auth/refresh` with `credentials: "include"` to restore the session from the httpOnly cookie.
2. **All auth calls need `credentials: "include"`** (fetch) or `withCredentials: true` (axios), so the browser sends and stores the `rm_refresh` cookie.
3. **On `401 AUTH_TOKEN_EXPIRED`**, call `/auth/refresh` once, then retry the original request. Share a single in-flight refresh promise across concurrent requests. Refresh tokens rotate, and two parallel refreshes with the same cookie look like token reuse and end the session.
4. **On logout**, call `/auth/logout` and drop the in-memory access token.
5. **Identify users by `user.id`** (a UUID). Never send `userId` in bodies; the API derives it from the token and rejects unknown fields.
6. **Show field errors** from `errors[].field`. Nested paths use dots, e.g. `preferences.1.preferenceValue`.
7. **Onboarding order:** `POST /profile` → `POST /lifestyle` → `POST /lifestyle/preferences`. Use `GET /profile/completion` to drive the progress bar and "what's missing" prompts.
8. **Option lists:** use the values in [Reference values](#reference-values). Labels are the frontend's choice.
9. **Cross-site deployment:** when the web app and the API are on different sites (Vercel + Render), the API needs `COOKIE_SAMESITE=none`, `COOKIE_SECURE=true`, and `CORS_ORIGINS` set to the exact frontend origin.

## Known limitations

- Access tokens can't be revoked before they expire (≤ 15 min); logout revokes the refresh session only.
- Rate limits use an in-memory store, which is correct for one instance. Move to Redis before scaling horizontally.
- Email and phone are not verified yet (`isEmailVerified` / `isPhoneVerified` stay `false`). There's no password reset flow yet.
- Profile images are URLs only; uploads (S3/Cloudinary) come later.
- `age` is stored as a number and doesn't advance on its own. Consider collecting date of birth before launch.
