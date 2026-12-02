# RoomieMatch Web

Next.js 16 (App Router) frontend for RoomieMatch: the marketing site (Phase 1), the signed-in app for registration, login, onboarding and profile management (Phase 2B), and roommate discovery and matching (Phase 3B).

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
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000/api` | Base URL of the API. The browser calls it directly (cross-origin). Baked in at `next build`, so rebuild after changing it. |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Canonical URL for metadata and sitemap |

Backend settings that matter for the web app:
- `CORS_ORIGINS` must include the web origin (the browser calls the API cross-origin, and the refresh/logout Origin check uses it).
- Cross-site deployments (e.g. Vercel + Render) need `COOKIE_SAMESITE=none` + `COOKIE_SECURE=true` (the API's production default) for the refresh cookie.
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
| `/discover` | **Phase 3B.** Swipe deck: one card at a time with photo (or initials), name/age, occupation, neighbourhoods, budget, move-in, room requirement, server compatibility %, lifestyle tags, hobbies. Like/Pass/Save/Profile buttons, drag (mouse + touch), keyboard (← pass, → like, S save), undo last pass. Viewer's location + budget, filter count, profiles-to-review count. Desktop: sidebar + compatibility panel; mobile: sticky action bar + bottom nav. |
| `/discover/filters` | Neighbourhood, budget range, sleep schedule, smoking, drinking, work routine, pets, minimum compatibility, sort. Apply / reset / active count. |
| `/discover/profile/[userId]` | Full profile, compatibility breakdown, "Why you match" / "Potential differences", shared interests, Like / Pass / Save, Report (coming soon) and Block. |
| `/matches` | Confirmed mutual matches (active, or including ended), snapshot score, match date, "Load more". |
| `/matches/[matchId]` | Match details (company shown only after a match), current compatibility, "Conversation — coming soon", Unmatch, Report, Block. |
| `/saved-profiles` | Saved profiles with View / Like / Remove. |

The public pages (home, about, contact, privacy, terms) also restore the session: a signed-in visitor sees **Open app** and their name instead of Login / Get Started (the buttons stay hidden while the session is being restored, so "Login" never flashes).

`/get-started` redirects to `/register`. Signed-in users with a complete profile land on `/discover` (`HOME_ROUTE`); the discovery routes send incomplete profiles to `/onboarding`.

## Architecture

```
src/
├── app/
│   ├── (auth)/            login, register, forgot-password: split brand layout, session restore, redirect-if-signed-in
│   ├── (app)/             onboarding, profile, profile/edit, profile/lifestyle: ProtectedRoute + app header
│   │   └── (matching)/    discover, discover/filters, discover/profile/[userId], matches, matches/[matchId], saved-profiles
│   │                      (MatchingShell: 100% profile required, sidebar / bottom nav)
│   └── …                  Phase 1 marketing pages
├── components/
│   ├── ui/                shadcn primitives (brand-themed)
│   ├── forms/             Field, OptionCards, ChipSelect, LocalityMultiSelect, TimeSelect, RupeeInput, SegmentedControl
│   ├── auth/              RegisterForm, LoginForm, PasswordInput, PasswordStrength, FormAlert
│   ├── onboarding/        OnboardingFlow (orchestrator), OnboardingShell, PreferenceCard, steps/*
│   ├── profile/           ProfileDashboard, ProfileHeader, CompletionCard, SummaryCard, PreferencesList, editors
│   ├── matching/          MatchingShell, DiscoverScreen, SwipeCard, DiscoveryCard, Compatibility*, MatchModal,
│   │                      FiltersForm, ProfileView, MatchDetailScreen, MatchesScreen, SavedScreen, safety dialogs
│   ├── providers/         AuthBootstrap, ProtectedRoute, GuestRedirect
│   └── app/               AppHeader, UserAvatar, PageLoader, LoadError
├── services/              auth / profile / lifestyle / discovery / matches / saved-profiles / blocks: typed calls
├── lib/api/               client.ts (the only fetch wrapper), errors.ts (ApiError)
├── lib/                   onboarding.ts, summaries.ts, routes.ts, validation.ts, form-errors.ts,
│                          discovery-filters.ts (filters → query), roommate-display.ts (formatting only)
├── schemas/               api.ts + matching.ts (response validation), auth.ts, onboarding.ts (form schemas)
├── store/                 auth-store (memory only), onboarding-store (draft, persisted),
│                          discovery-store (deck cache, filters, saved state)
├── hooks/                 useStepForm, useProfileData, useSectionSaves, useLogout,
│                          useProfileActions (like/pass/save/block), useResource, usePagedList
├── constants/             enums.ts (backend values), options.ts (labels, descriptions, icons)
├── types/api.ts           request payload types
└── test/                  MSW server + setup (tests only)
```

- Step forms are reused by the edit pages. Each takes a `formId`, so the onboarding shell or an edit card can submit it.
- Onboarding logic that doesn't need the DOM (server → answers, answers → payloads, preference drafts) lives in `lib/onboarding.ts` and is unit-tested.

## API & authentication

**Cross-origin API.** The browser calls `NEXT_PUBLIC_API_URL` directly (the earlier same-origin proxy was removed in the deployment-config commit). Locally `localhost:3000` → `localhost:4000` is same-site, so the `SameSite=Lax` refresh cookie works. In production across different sites the cookie is `SameSite=None; Secure`, which browsers that block third-party cookies (Safari, Firefox strict) may refuse; see Known limitations.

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
| Redirect to discovery | `GET /discovery` (3A) | `HOME_ROUTE = "/discover"` | — |

### Phase 3B contract notes

All types follow the real responses. Every endpoint was checked against the zod schemas on a running API; two README gaps were found that way and the schemas follow the code:
- `endedByMe` is `null` (not `false`) while a match is active.
- `POST /saved-profiles/:userId` returns the saved item itself as `data` (`{ savedAt, user }`), not `{ saved: … }`.

| Brief | API today | Frontend handling | Needed from the backend |
|---|---|---|---|
| Filter by cleaning / food | Not a discovery query parameter | Not shown; a note says both still count in the score | `cleaningFrequency`, `foodPreference` filters |
| Filter by city | Location is always the viewer's own city | City shown read-only with a link to edit the profile | More cities |
| Save filter preferences | No endpoint | Remembered in `sessionStorage` for the tab, cleared on logout | Saved-filter endpoint |
| Undo | No delete-action endpoint; PASS → LIKE is allowed | "Undo pass" brings the last passed card back so it can be re-decided | — |
| Report | No reporting endpoint | Report opens an honest "coming soon" dialog that offers Block | Reports + moderation |
| Start conversation | Chat is Phase 4 | CTA opens the match page, labelled "Chat coming soon"; the button there is disabled | Chat |
| Notifications | None | Bell opens a "coming soon" popover | Notifications |
| Profiles remaining | `pagination.total` | "N compatible flatmates to review" from the last fetch minus actions since | — |
| Photos | `profileImage` URL only, no uploads | Initials placeholder; `<img loading="lazy">` (arbitrary hosts can't use `next/image` without a remote allow-list) | Upload endpoint + image CDN |
| Demo profiles | No `isDemo` flag | Seeded "… Demo" users show as e.g. "Aanya D."; the app has no mock data | `isDemo` flag on cards |

### Discovery behaviour

- **Scores are never computed in the browser.** Every %, breakdown, strength and difference is rendered from the API response.
- **No optimistic actions.** A swipe or tap holds the card until `POST /discovery/action` succeeds, then the card leaves. On failure it springs back with a toast (rate limit, network, etc.). A profile that became unavailable (404) or is already matched (409) leaves the deck.
- **No duplicate requests.** One in-flight action per profile; buttons, gestures and keys are ignored while it's pending.
- **Match screen only on `isMatch: true`.**
- **Deck caching.** The deck is kept in `discovery-store` and reused when you come back from a profile (same filters, same profile version). Acted-on ids are never shown again. When ≤ 3 cards remain and the server has more, page 1 is fetched again (the API excludes acted-on profiles) and only unseen profiles are appended.
- **Pages stay alive.** With Cache Components, Next.js keeps up to 3 visited routes hidden (React `<Activity>`); effects (the keyboard listener, data loads) stop while hidden, and the match modal closes when its page is hidden.

## Testing

```bash
npm test -w apps/web          # Vitest: 92 unit + component tests (MSW mocks, test-only)
npm run test:e2e -w apps/web  # Playwright: against a REAL running web + API + MySQL
```

**Vitest** covers:
- the API client: envelope, Bearer header, field errors, network and proxy failures, contract mismatch, refresh-and-retry, single-flight refresh, session clearing;
- onboarding mapping and preference payloads;
- validation helpers, including open-redirect protection;
- the draft store (per-user scoping, local-wins merge, no tokens persisted);
- RegisterForm and LoginForm (validation, 409 field mapping, 401/429 messages, network errors);
- step validation, restoring answers and server-error mapping;
- the boundaries minimum, PreferenceCard behaviour, and ProtectedRoute states;
- **Phase 3B:** filters → query mapping; deck caching, refill de-duplication, undo and owner reset; the discover screen (server score display, LIKE body, next card only after success, duplicate-tap and key prevention, match modal only on `isMatch`, 404/429 handling, keyboard, save, empty / filtered-empty / end-of-deck / error / incomplete states); profile page (shared interests, like, matched state, 404, block confirmation, report); matches (list, empty, load-more without duplicates, error); match detail (chat disabled + coming soon, unmatch); saved (remove, like, match); filters (apply, budget validation, reset); MatchingShell redirect for incomplete profiles.

**Playwright** (desktop 1280px + mobile 375px projects) covers:
- **Auth:** route protection with `?next`, registration validation, password toggle, register → onboarding, session surviving reload, no tokens in web storage, httpOnly cookie, duplicate-email error, generic login errors.
- **Full journey:** steps 1–7 with validation and Back preserving answers → 100% → profile → edit profile → edit lifestyle and preferences → logout → protected redirect → login lands on profile.
- **Draft:** it survives a reload.
- **Layout:** no horizontal overflow at 375, 390, 768, 1280 and 1440px, with screenshots in `e2e/.results/screens/`.
- **Discovery (3B):** fictional users seeded through the API; real **mouse drag** (desktop) and **CDP touch events** (mobile) swipe right → LIKE; like → server-confirmed mutual match → match screen (fits 375px) → match page with disabled chat; save; full profile; keyboard / touch pass; undo; filters with an empty result and reset; matches and saved lists; incomplete-profile redirect; every matching screen at all five widths.
- **Console:** no console errors anywhere, apart from the browser's own "Failed to load resource" lines for expected 401/404 responses.

To run e2e locally:
1. Start the API with relaxed rate limits (`AUTH_RATE_LIMIT_MAX=10000 LOGIN_RATE_LIMIT_MAX=1000 DISCOVERY_ACTION_RATE_LIMIT_MAX=10000`) and `CORS_ORIGINS` set to the web origin. Every e2e registration comes from one IP, so the production limits trip quickly.
2. Build the web app with `NEXT_PUBLIC_API_URL` pointing at that API and `npm start -w apps/web`.
3. Run `E2E_BASE_URL=http://localhost:3000 E2E_API_URL=http://localhost:4000/api npm run test:e2e -w apps/web`.

The discovery spec isolates each run with its own neighbourhood and a budget band unique to the run, so it can run repeatedly against the same database.

Use `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to point at an existing Chromium, or run `npx playwright install chromium` once.

## Known limitations

- **Unsaved-changes prompt:** it guards reloads and tab closes (`beforeunload`), but not in-app link clicks. The App Router has no navigation-blocking API yet.
- **Onboarding draft:** it's in localStorage (questionnaire answers only, no credentials), so on a shared computer it stays until logout or finish.
- **Expected console lines:** a new user's first onboarding load requests `GET /lifestyle/me`, which returns 404 until the questionnaire exists. That's part of the contract; the browser logs it as a failed resource.
- **Server rendering:** protected pages render client-side after the session is restored; the server never sees the refresh cookie (it belongs to the API origin and is scoped to `/api/v1/auth`).
- **Cross-site cookies in production:** with web and API on different sites, sessions depend on the browser accepting a `SameSite=None` cookie. Serving both from one site (e.g. `app.` + `api.` subdomains, or restoring a same-origin proxy) avoids that.
- **Discovery deck:** pages shift as you act (offset pagination), so the deck re-reads page 1 rather than paging forward. The API scores at most `DISCOVERY_CANDIDATE_POOL` (500) candidates per request.
- **"You've seen everyone" vs "nobody fits":** told apart with a per-tab flag (did you like/pass anyone in this tab). In a new tab, an empty deck shows the "couldn't find compatible flatmates" message with suggestions.
- **Saved state on cards:** seeded from the first 50 saved profiles; a profile beyond that shows "Save" until tapped (saving is idempotent, so the result is still correct).
- **Swipe tests:** gestures are tested in Playwright (real mouse and touch). jsdom can't simulate drag physics, so Vitest covers the buttons and keyboard paths.
- **Report, chat, notifications, photo uploads:** not built; shown as "coming soon".
