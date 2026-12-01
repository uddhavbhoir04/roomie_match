# RoomieMatch Web

Next.js 16 (App Router) frontend for RoomieMatch: the marketing site (Phase 1) and the signed-in app for registration, login, onboarding and profile management (Phase 2B).

All data comes from the RoomieMatch REST API (`apps/api`). There's no fake auth and no mock data in the app. Mocks exist only inside the test suite (`src/test/`).

## Stack

Next.js 16.4 · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui (Radix) · Lucide · Motion · React Hook Form + zod · Zustand · Vitest + Testing Library + MSW · Playwright

## Running

```bash
# from the repository root, with the API running on :4000 (see apps/api/README.md)
cp apps/web/.env.example apps/web/.env.local
npm run dev:web            # http://localhost:3000
```

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `/api` | Base URL the browser uses. Keep `/api` to use the same-origin proxy. |
| `BACKEND_URL` | `http://localhost:4000` | Server-side: where Next.js proxies `/api/*`. Read when the dev server starts and baked in at `next build`, so rebuild after changing it. |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Canonical URL for metadata and sitemap |

Backend settings that matter for the web app:
- `CORS_ORIGINS` must include the web origin. The refresh/logout Origin check uses it even through the proxy.
- `TRUST_PROXY` must equal the number of proxies between the browser and Express, so rate limits apply per real client IP:
  - local `next dev`/`next start`: `1`
  - Vercel → Render: Vercel's proxy plus Render's load balancer, typically `2`. Verify against the headers you actually see before launch.

## Screens

| Route | What it does |
|---|---|
| `/register` | Name, email, optional Indian mobile, password + confirm, terms. Client validation, password strength, show/hide, API field errors (e.g. duplicate email) mapped onto inputs. |
| `/login` | Email + password. A generic message on bad credentials; rate-limit and suspended-account messages. Then routes to `?next`, onboarding (incomplete) or `/profile` (complete). |
| `/forgot-password` | Honest placeholder; no reset endpoint exists yet. |
| `/onboarding?step=1…7` | 7-step onboarding: basic info → location & budget → sleep & routine → cleanliness & habits → lifestyle & interests → importance & boundaries → review. |
| `/profile` | Dashboard: header, completion, lifestyle summary, preferences, a "matching coming soon" card, logout. |
| `/profile/edit` | Name, about you, location & budget (each saves independently). |
| `/profile/lifestyle` | Routine, habits, interests, roommate preferences. |

`/get-started` redirects to `/register`.

## Architecture

```
src/
├── app/
│   ├── (auth)/            login, register, forgot-password: split brand layout, session restore, redirect-if-signed-in
│   ├── (app)/             onboarding, profile, profile/edit, profile/lifestyle: ProtectedRoute + app header
│   └── …                  Phase 1 marketing pages
├── components/
│   ├── ui/                shadcn primitives (brand-themed)
│   ├── forms/             Field, OptionCards, ChipSelect, LocalityMultiSelect, TimeSelect, RupeeInput, SegmentedControl
│   ├── auth/              RegisterForm, LoginForm, PasswordInput, PasswordStrength, FormAlert
│   ├── onboarding/        OnboardingFlow (orchestrator), OnboardingShell, PreferenceCard, steps/*
│   ├── profile/           ProfileDashboard, ProfileHeader, CompletionCard, SummaryCard, PreferencesList, editors
│   ├── providers/         AuthBootstrap, ProtectedRoute, GuestRedirect
│   └── app/               AppHeader, UserAvatar, PageLoader, LoadError
├── services/              auth / profile / lifestyle: typed calls to each endpoint
├── lib/api/               client.ts (the only fetch wrapper), errors.ts (ApiError)
├── lib/                   onboarding.ts (pure mapping), summaries.ts, routes.ts, validation.ts, form-errors.ts
├── schemas/               api.ts (response validation), auth.ts, onboarding.ts (form schemas)
├── store/                 auth-store (memory only), onboarding-store (draft, persisted)
├── hooks/                 useStepForm, useProfileData, useSectionSaves, useLogout
├── constants/             enums.ts (backend values), options.ts (labels, descriptions, icons)
├── types/api.ts           request payload types
└── test/                  MSW server + setup (tests only)
```

- Step forms are reused by the edit pages. Each takes a `formId`, so the onboarding shell or an edit card can submit it.
- Onboarding logic that doesn't need the DOM (server → answers, answers → payloads, preference drafts) lives in `lib/onboarding.ts` and is unit-tested.

## API & authentication

**Same-origin proxy.**
- The browser calls `/api/*` on the web origin, and `next.config.ts` rewrites it to `BACKEND_URL`.
- The refresh cookie is therefore first-party, so Safari and Firefox third-party-cookie blocking doesn't break sessions, and no CORS is involved.

**Session handling.**
- **Access token** (15 min): kept **in memory only** (Zustand) and sent as `Authorization: Bearer`. It's never written to localStorage or sessionStorage; Playwright asserts this.
- **Refresh token:** the backend's httpOnly `rm_refresh` cookie (path `/api/v1/auth`), which JavaScript can't read.
- **On page load,** `AuthBootstrap` calls `POST /auth/refresh` to restore the session.
- **On `401 AUTH_TOKEN_EXPIRED`,** the client refreshes once and retries. Refresh is **single-flight within a tab and serialised across tabs with the Web Locks API**. Refresh tokens rotate, and presenting one twice would trip the backend's reuse detection and end the session.
- **Refresh failure or `AUTH_TOKEN_INVALID`** clears the session; protected pages then redirect to `/login?next=…` (only same-origin relative paths are honoured).
- **Logout** calls `POST /auth/logout` (revokes the refresh session) and drops the access token and onboarding draft. The backend can't revoke an issued access token; removing it from memory is what ends its use in this browser.
- **Authorisation:** route guards are UX only. The API authorises every request.

**Response handling.**
- Every response is validated with zod (`schemas/api.ts`). A shape mismatch surfaces as `CONTRACT_ERROR` instead of rendering bad data.
- Errors become `ApiError` (`status`, `code`, `errors[]`). Forms map `errors[].field` onto inputs, and everything else becomes a friendly message: network down, backend unavailable, rate-limited.

## Onboarding behaviour

| Step | Saved to the server | When |
|---|---|---|
| 1 Basic info | `PUT /profile/me` | On Continue |
| 2 Location & budget | `PUT /profile/me` | On Continue |
| 3 Sleep & routine | Local draft (or `PUT /lifestyle/me` if the lifestyle already exists) | On Continue |
| 4 Cleanliness & habits | Same as step 3 | On Continue |
| 5 Lifestyle & interests | `POST /lifestyle` with steps 3–5 (or `PUT` if it exists) | On Continue |
| 6 Importance & boundaries | `POST /lifestyle/preferences` (≥ 3 required) | On Continue |
| 7 Review | Reads `GET /profile/completion`; Finish needs 100% | Finish → `/profile` |

- **Draft:** answers are kept in a per-user Zustand draft persisted to localStorage, so Back, refreshes and a resumed session never lose data. The draft holds no tokens and is cleared on finish and on logout.
- **Resume:** on load, server data is merged under the draft and the flow opens at the first incomplete step. Users can't skip ahead of where they've been.
- **Navigation:** steps are in the URL (`?step=`), so the browser Back button works.
- **Unsaved changes:** a `beforeunload` warning appears while the current step (or an edit section) has unsaved changes.

## Backend contract notes

The frontend follows the API exactly. Where the Phase 2B brief asked for something the API doesn't support yet, the UI is honest about it:

| Brief | API today | Frontend handling | Needed from the backend |
|---|---|---|---|
| Profile photo upload | `profileImage` takes an https URL only; no upload endpoint | Initials avatar + "Photo uploads are coming soon" | Signed upload endpoint (S3/Cloudinary) |
| Pick other cities | Only `mumbai` is accepted | Pune, Bengaluru, Hyderabad, Delhi NCR shown disabled as "coming soon" | Add cities to `src/config/locations.ts` |
| Gender not in step 1 | `gender` is required for a complete profile | Gender added to step 1 | — |
| Food preference in steps 1 and 5 | Single field `profile.foodPreference` | Asked once (step 1). The roommate-side food preference is in step 6. | — |
| "Do you like sharing groceries or meals?" | No such field | **Omitted** | New lifestyle field + preference key |
| 4 importance options incl. non-negotiable | `importanceLevel` (flexible / important / very_important) + `isNonNegotiable` | 3-level selector + separate non-negotiable switch | — |
| Save progress on every step | `POST /lifestyle` needs all 11 answers; `PUT` 404s until created | Steps 3–4 kept in the local draft until step 5 | Allow partial lifestyle creation (optional) |
| Remove a saved preference | Preferences are upsert-only; no delete | Saved preferences show a lock and can't be switched off | `DELETE /lifestyle/preferences/:key` |
| Remember me | Refresh session is always 30 days | Omitted | — |
| Terms acceptance | Consent isn't stored | Required checkbox on the client only | Store consent version + timestamp (DPDP) |
| Forgot password | No endpoint | Placeholder page | Reset-token flow + email |
| Redirect to discovery | No discovery yet | `HOME_ROUTE = "/profile"` (`lib/routes.ts`) | Phase 3 |

## Testing

```bash
npm test -w apps/web          # Vitest: 45 unit + component tests (MSW mocks, test-only)
npm run test:e2e -w apps/web  # Playwright: against a REAL running web + API + MySQL
```

**Vitest** covers:
- the API client: envelope, Bearer header, field errors, network and proxy failures, contract mismatch, refresh-and-retry, single-flight refresh, session clearing;
- onboarding mapping and preference payloads;
- validation helpers, including open-redirect protection;
- the draft store (per-user scoping, local-wins merge, no tokens persisted);
- RegisterForm and LoginForm (validation, 409 field mapping, 401/429 messages, network errors);
- step validation, restoring answers and server-error mapping;
- the boundaries minimum, PreferenceCard behaviour, and ProtectedRoute states.

**Playwright** (desktop 1280px + mobile 375px projects) covers:
- **Auth:** route protection with `?next`, registration validation, password toggle, register → onboarding, session surviving reload, no tokens in web storage, httpOnly cookie, duplicate-email error, generic login errors.
- **Full journey:** steps 1–7 with validation and Back preserving answers → 100% → profile → edit profile → edit lifestyle and preferences → logout → protected redirect → login lands on profile.
- **Draft:** it survives a reload.
- **Layout:** no horizontal overflow at 375, 390, 768, 1280 and 1440px, with screenshots in `e2e/.results/screens/`.
- **Console:** no console errors anywhere, apart from the browser's own "Failed to load resource" lines for expected 401/404 responses.

To run e2e locally:
1. Start the API with relaxed rate limits (`AUTH_RATE_LIMIT_MAX=10000 LOGIN_RATE_LIMIT_MAX=1000`). Every e2e registration comes from one IP, so the production limits trip quickly.
2. Build the web app with `BACKEND_URL` pointing at that API and `npm start -w apps/web`.
3. Run `E2E_BASE_URL=http://localhost:3000 npm run test:e2e -w apps/web`.

Use `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to point at an existing Chromium, or run `npx playwright install chromium` once.

## Known limitations

- **Unsaved-changes prompt:** it guards reloads and tab closes (`beforeunload`), but not in-app link clicks. The App Router has no navigation-blocking API yet.
- **Onboarding draft:** it's in localStorage (questionnaire answers only, no credentials), so on a shared computer it stays until logout or finish.
- **Expected console lines:** a new user's first onboarding load requests `GET /lifestyle/me`, which returns 404 until the questionnaire exists. That's part of the contract; the browser logs it as a failed resource.
- **Server rendering:** protected pages render client-side after the session is restored. The proxy can't read the refresh cookie on page requests, because it's scoped to `/api/v1/auth`.
