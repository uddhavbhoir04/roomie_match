# RoomieMatch

> **Find your space. Match your lifestyle.**

RoomieMatch is an India-first, lifestyle-based roommate matching platform. Instead of matching only on rent and location, people match on how they actually live — sleep schedule, cleanliness, smoking and drinking, food, pets, guests, work routine and privacy — with each preference marked **flexible**, **important** or **non-negotiable**.

Launching first in **Mumbai**: Andheri, Powai, Bandra, Thane and Navi Mumbai.

**Current status: Phase 4A complete — backend real-time chat, notifications, and safety APIs.**
- **Phase 1:** product docs, design system and landing page.
- **Phase 2:** accounts, onboarding and profiles, end to end (API in 2A, screens in 2B).
- **Phase 3:** roommate discovery, compatibility scoring with hard constraints, like/pass, mutual matches, saved profiles, blocking and stats — API in 3A, screens in 3B (swipe deck, filters, full profiles, match screen, matches and saved lists).

Chat, notifications, reporting, verification, listings and payments are **not built yet** (see [Roadmap](#roadmap)). Where the screens mention them, they say "coming soon".

Docs: [`apps/api/README.md`](apps/api/README.md) (API) · [`apps/web/README.md`](apps/web/README.md) (frontend) · [`docs/MATCHING.md`](docs/MATCHING.md) (matching formula).

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router, Turbopack, Cache Components) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui (Radix) · Lucide · Motion (Framer Motion) |
| Backend | Node.js · Express 5 · TypeScript (ESM) · zod · pino · JWT (jsonwebtoken) · bcrypt · express-rate-limit |
| Database | MySQL 8.0.17+ · Sequelize 6 (`mysql2`) · Umzug migrations |
| Planned | Redis · Socket.IO · Razorpay · S3/Cloudinary |
| Hosting | Vercel (web) · Render (API) · managed MySQL |
| Tooling | npm workspaces · ESLint 9 (flat config) · tsx · Vitest + Supertest |

Architecture: a **modular monolith** (see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).

## Folder structure

```
roomiematch/
├── apps/
│   ├── web/                       # Next.js frontend (see apps/web/README.md)
│   │   ├── e2e/                   # Playwright end-to-end tests (real stack)
│   │   └── src/
│   │       ├── app/               # (auth) login/register, (app) onboarding/profile, marketing pages
│   │       ├── components/        # ui, forms, auth, onboarding, profile, providers, landing, layout
│   │       ├── services/          # typed API calls (auth, profile, lifestyle)
│   │       ├── lib/api/           # fetch client: envelope, errors, token refresh
│   │       ├── schemas/           # zod: API responses + form validation
│   │       ├── store/             # Zustand: in-memory auth, onboarding draft
│   │       ├── hooks/ constants/ types/ data/
│   │       └── test/              # MSW mocks (tests only)
│   └── api/                       # Express backend (see apps/api/README.md)
│       ├── src/
│       │   ├── config/            # env (zod-validated), logger (pino), supported locations
│       │   ├── constants/         # allowed lifestyle/profile enum values
│       │   ├── database/          # Sequelize, Umzug migrator + CLI, migrations/, seeders/
│       │   ├── models/            # User, profile, location, lifestyle, preferences, refresh tokens, likes, matches, saved, blocks, views
│       │   ├── middlewares/       # auth, validate, rate-limit, origin-check, error-handler, …
│       │   ├── modules/           # auth/, profile/, lifestyle/, matching/ (scoring engine), discovery/, matches/,
│       │   │                      # saved-profiles/, blocks/, health/ (routes · controller · service · validator)
│       │   ├── routes/            # /api router, /api/v1 router
│       │   ├── utils/             # AppError, response helpers, jwt, password, phone
│       │   ├── app.ts             # Express app factory
│       │   └── server.ts          # Boot + graceful shutdown
│       ├── tests/                 # Vitest + Supertest API tests
│       └── postman/               # Postman collection
├── docs/
│   ├── PRD.md                     # Product requirements, personas, roles, metrics
│   ├── USER_JOURNEY.md            # 14-step journey with implementation status
│   ├── ARCHITECTURE.md            # System design, modules, deployment
│   ├── DATABASE_DESIGN.md         # Table specs + Mermaid ER diagram
│   ├── MATCHING.md                # Compatibility formula, weights, hard constraints, worked example
│   ├── API_CONVENTIONS.md         # Envelope, errors, auth, rate limits, pagination
│   ├── DESIGN_SYSTEM.md           # Tokens, typography, components, a11y
│   └── schema.sql                 # Future-phase table designs (Phase 2 tables live in migrations)
├── package.json                   # npm workspaces + root scripts
├── .nvmrc  .editorconfig  .gitignore
└── README.md
```

## Prerequisites

- **Node.js ≥ 20.9** (developed and tested on Node 24 — see `.nvmrc`)
- **npm ≥ 10**
- **MySQL 8.0.16+** (only needed for `/api/health/db` and trying the schema; the landing page and `/api/health` work without it)

## Installation

```bash
git clone <repo-url> roomiematch
cd roomiematch
npm install          # installs both workspaces (apps/web, apps/api)
```

## Environment configuration

Copy the examples and fill in your values. Real `.env` files are git-ignored.

```bash
cp apps/web/.env.example apps/web/.env.local
cp apps/api/.env.example apps/api/.env
```

**`apps/web/.env.local`**

| Variable | Example | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Canonical URL for metadata, sitemap, OG |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000/api` | API base URL the browser calls directly (cross-origin; baked in at build time) |

**`apps/api/.env`**

| Variable | Default | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | `development` / `test` / `production` |
| `PORT` | `4000` | API port |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated allowed origins |
| `LOG_LEVEL` | `info` | pino level |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3306` | MySQL host/port |
| `DB_NAME` | `roomiematch` | Database name |
| `DB_USER` / `DB_PASSWORD` | — | Database credentials |
| `DB_POOL_MAX` | `10` | Connection pool size |
| `DB_LOGGING` | `false` | Log SQL (debug level) |
| `DB_SSL` | `true` in example | TLS to MySQL (see note below) |
| `DB_SSL_REJECT_UNAUTHORIZED` | `true` (code default) | Set `false` **only** locally for self-signed certs |
| `DB_SSL_CA` | — | CA certificate for managed MySQL (single line, `\n` escaped) |

> **MySQL 8+ auth note:** the default `caching_sha2_password` plugin requires TLS on a user's first login. Keep `DB_SSL=true`. Local Homebrew/Docker MySQL uses a self-signed certificate, so set `DB_SSL_REJECT_UNAUTHORIZED=false` locally; in production keep it `true` and provide `DB_SSL_CA` if your provider requires it.

The API validates its environment at startup and exits with a readable message if anything is invalid.

## Database setup

```bash
# 1. Create a database and a dedicated user
mysql -u root -p <<'SQL'
CREATE DATABASE roomiematch CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'roomiematch'@'localhost' IDENTIFIED BY 'choose-a-strong-password';
GRANT ALL PRIVILEGES ON roomiematch.* TO 'roomiematch'@'localhost';
SQL
```

Then create the tables with migrations (the source of truth) and, optionally, fictional demo users:

```bash
cp apps/api/.env.example apps/api/.env   # set DB_* and JWT_ACCESS_SECRET
npm run db:migrate -w apps/api
npm run db:seed -w apps/api              # optional: 6 *.demo@example.com users, password DemoPass123
```

`docs/schema.sql` contains only the design of future-phase tables and can be loaded **after** migrating (throwaway databases only). For tests, also create `roomiematch_test`; see [`apps/api/README.md`](apps/api/README.md#database) for every database command.

## Running the project

### Frontend (http://localhost:3000)

```bash
npm run dev:web
```

### Backend (http://localhost:4000)

```bash
npm run dev:api
```

```bash
curl http://localhost:4000/api/health
# {"success":true,"message":"RoomieMatch API is running"}

curl http://localhost:4000/api/health/db
# 200 {"success":true,"message":"Database is reachable","data":{"database":"up","latencyMs":1}}
# 503 {"success":false,"error":{"code":"SERVICE_UNAVAILABLE",...}} when MySQL is down
```

The API starts even if MySQL is unreachable (it logs a warning), so frontend work is never blocked by the database.

## Test data for discovery & matching

With the API running, create a ready-to-use set of **fictional** accounts for trying discovery, swiping, matches and saved profiles:

```bash
npm run seed:test-data                                   # uses http://localhost:4000/api
API_URL=http://localhost:4000/api npm run seed:test-data # or point it at another local API
```

Log in at http://localhost:3000 with **`rm-test.main@example.com`** / **`TestPassword123`** (all test accounts share this password).

| Account | What you should see as the main user |
|---|---|
| Meera Iyer | In discovery, top score. Already likes you, so **Like → "It's a Match!"** |
| Zara Khan | In discovery, lower score (night owl, remote). Already likes you |
| Kabir Malhotra, Nisha Rao, Dev Patel | In discovery with different scores and differences |
| Rohit Verma | In discovery **and** under Saved |
| Ananya Das | Already matched → under **Matches** |
| Arjun Nair | Hidden: smokes regularly (your non-negotiable) |
| Vikram Singh | Hidden: his non-negotiable is a male flatmate (checked both ways) |
| Priya Menon | Hidden: only Thane (no shared neighbourhood) |
| Sameer Joshi | Hidden: budget doesn't overlap |
| `rm-test.incomplete@example.com` | Registered only → login and `/discover` send you to onboarding |

How it works:
- `scripts/seed-test-data.mjs` uses only the public API (register → profile → lifestyle → preferences → likes/saves). Nothing is inserted into the database directly, and no backend code is involved.
- It's safe to re-run: existing accounts are logged into and their answers reset. It prints the main account's discovery list with the server's scores.
- Each run makes up to ~26 auth requests. The API's default limit is 50 per 15 minutes, so if you re-run it several times in a row, wait or raise `AUTH_RATE_LIMIT_MAX` in your local `apps/api/.env`.
- Likes, passes and unmatches you make while testing are kept. To start over, delete the test accounts; everything else is removed with them:

  ```sql
  DELETE FROM users WHERE email LIKE 'rm-test.%@example.com';
  ```

  Then run `npm run seed:test-data` again. Only do this on a local or development database, and **never run the seeder against production**.

## Development commands

Run from the repository root:

| Command | What it does |
|---|---|
| `npm run dev:web` | Next.js dev server (Turbopack) on port 3000 |
| `npm run dev:api` | API with `tsx watch` on port 4000 (loads `apps/api/.env` if present) |
| `npm run lint` | ESLint for web and API |
| `npm run typecheck` | `tsc --noEmit` for web (after `next typegen`) and API |
| `npm run test:api` | API test suite (needs a `_test` MySQL database; see `apps/api/.env.test.example`) |
| `npm run test:web` | Web unit + component tests (Vitest) |
| `npm run test:e2e -w apps/web` | Playwright e2e against a running web + API (see `apps/web/README.md`) |
| `npm run db:migrate -w apps/api` | Apply database migrations (`db:migrate:undo`, `db:migrate:status`, `db:seed`, `db:seed:undo` also available) |
| `npm run seed:test-data` | Create fictional accounts for testing discovery & matching via the API (see [Test data](#test-data-for-discovery--matching)) |
| `npm run build` | Production builds of API (`dist/`) and web (`.next/`) |
| `npm run build:web` / `npm run build:api` | Build one app |
| `npm start -w apps/web` | Serve the production web build |
| `npm start -w apps/api` | Run the compiled API (`node dist/server.js`) |

## Deployment

- **Web → Vercel:** set the project root to `apps/web`; add `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_API_URL`.
- **API → Render:** root `apps/api`, build `npm ci && npm run build`, start `npm start`, health check `/api/health`. Set all `DB_*` variables and `CORS_ORIGINS` to the Vercel domain.
- **Database:** managed MySQL 8 in an Indian region with TLS and automated backups.

Details in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#11-deployment).

## Documentation

| Doc | Contents |
|---|---|
| [PRD](docs/PRD.md) | Vision, problem, personas, features, MVP, revenue, roles, requirements, metrics |
| [User journey](docs/USER_JOURNEY.md) | 14 steps from visit to move-in, with Phase 1 status |
| [Architecture](docs/ARCHITECTURE.md) | Modular monolith, request lifecycle, modules, infra, deployment |
| [Matching engine](docs/MATCHING.md) | Formula, category weights, hard constraints, missing data, worked example |
| [Database design](docs/DATABASE_DESIGN.md) | 18 tables, ER diagram, indexes, sensitive data rules |
| [API conventions](docs/API_CONVENTIONS.md) | Envelope, errors, pagination, auth, rate limits |
| [Design system](docs/DESIGN_SYSTEM.md) | Colour, type, spacing, motion, components, accessibility |

## Roadmap

| Phase | Scope |
|---|---|
| **1 ✅** | Docs, DB design, design system, landing page, API foundation |
| **2A ✅** | Backend: email/password auth (JWT + rotating refresh tokens), profiles, lifestyle questionnaire & preferences, completion tracking, migrations, tests |
| **2B ✅** | Frontend: signup/login, 7-step onboarding, profile dashboard and editing, wired to the API; unit, component and e2e tests |
| **3A ✅** | Backend matching engine: discovery, weighted bidirectional scoring, hard constraints, like/pass, mutual matches, unmatch, saved profiles, blocking, stats |
| **3B ✅** | Frontend: swipe discovery deck (mouse, touch, keyboard), filters, compatibility breakdown, full profiles, mutual-match screen, matches, saved profiles, block |
| **4A ✅** | Backend real-time chat (Socket.IO + REST), read receipts, typing indicators, in-app notifications, user reporting & `/users/:userId/block` |
| next | Phase 4B (frontend chat & notifications UI), Redis caching, photo uploads |
| 5 | ID verification partner, meeting scheduler, post-meeting decisions |
| 6 | Room listings & images, listing managers |
| 7 | Razorpay: premium subscriptions, featured & verified listings |

## Honesty notes

- The roommate cards on the landing page are **fictional demo profiles** with illustrated avatars; their match scores are examples.
- Trust & safety features (phone/ID verification, verified listings, safe meetings, report/block) are presented as **planned**, not live.
- Contact email and social links in `apps/web/src/lib/site-config.ts` are placeholders to replace before launch.



(all share password TestPassword123):

Best for testing 2-user real-time chat (in a normal + incognito browser):

rm-test.main@example.com (Main user)
rm-test.ananya@example.com (Already mutually matched with main)
rm-test.meera@example.com (Already likes main — liking her creates an instant match + conversation)

Other seeded accounts:

rm-test.zara@example.com (Already likes main)
rm-test.kabir@example.com
rm-test.nisha@example.com
rm-test.dev@example.com
rm-test.rohit@example.com
rm-test.incomplete@example.com (Registered only — redirects to onboarding)