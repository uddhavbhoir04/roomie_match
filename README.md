# RoomieMatch

> **Find your space. Match your lifestyle.**

RoomieMatch is an India-first, lifestyle-based roommate matching platform. Instead of matching only on rent and location, people match on how they actually live — sleep schedule, cleanliness, smoking and drinking, food, pets, guests, work routine and privacy — with each preference marked **flexible**, **important** or **non-negotiable**.

Launching first in **Mumbai**: Andheri, Powai, Bandra, Thane and Navi Mumbai.

**Current status: Phase 1 — Product foundation & UI/UX.** This phase includes the product docs, database design, design system, a production-ready landing page and the backend foundation. Authentication, matching, chat, verification, listings and payments are **not built yet** (see [Roadmap](#roadmap)).

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router, Turbopack, Cache Components) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui (Radix) · Lucide · Motion (Framer Motion) |
| Backend | Node.js · Express 5 · TypeScript (ESM) · zod · pino |
| Database | MySQL 8 · Sequelize 6 (`mysql2`) |
| Planned | Redis · Socket.IO · JWT auth · Razorpay · S3/Cloudinary |
| Hosting | Vercel (web) · Render (API) · managed MySQL |
| Tooling | npm workspaces · ESLint 9 (flat config) · tsx |

Architecture: a **modular monolith** (see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).

## Folder structure

```
roomiematch/
├── apps/
│   ├── web/                       # Next.js frontend
│   │   ├── public/avatars/        # Illustrated (fictional) demo avatars
│   │   └── src/
│   │       ├── app/               # Routes: /, /about, /contact, /privacy, /terms, /login, /get-started
│   │       ├── components/
│   │       │   ├── ui/            # shadcn/ui primitives (themed)
│   │       │   ├── layout/        # Header, mobile nav, footer, page shells
│   │       │   ├── landing/       # Landing page sections
│   │       │   ├── roommate/      # Roommate card, compatibility ring, tags
│   │       │   └── motion/        # Shared FadeIn animation
│   │       ├── data/              # Demo profiles, FAQ, landing copy
│   │       ├── hooks/             # (Phase 2+)
│   │       ├── lib/               # site-config, formatters, utils
│   │       ├── styles/            # (reserved — tokens live in app/globals.css)
│   │       └── types/             # Domain types
│   └── api/                       # Express backend
│       └── src/
│           ├── config/            # env (zod-validated), logger (pino)
│           ├── database/          # Sequelize instance + connection helpers
│           ├── middlewares/       # request-id, not-found, error-handler
│           ├── modules/health/    # Phase 1 module (routes + controller)
│           ├── routes/            # /api router, /api/v1 router
│           ├── utils/             # AppError, response envelope helpers
│           ├── models/ controllers/ services/ validators/   # shared, cross-module (Phase 2+)
│           ├── app.ts             # Express app factory
│           └── server.ts          # Boot + graceful shutdown
├── docs/
│   ├── PRD.md                     # Product requirements, personas, roles, metrics
│   ├── USER_JOURNEY.md            # 14-step journey, Phase 1 vs planned
│   ├── ARCHITECTURE.md            # System design, modules, deployment
│   ├── DATABASE_DESIGN.md         # Table specs + Mermaid ER diagram
│   ├── API_CONVENTIONS.md         # Envelope, errors, pagination, auth plan
│   ├── DESIGN_SYSTEM.md           # Tokens, typography, components, a11y
│   └── schema.sql                 # Reference MySQL DDL (18 tables + seed)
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
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000/api` | API base URL (used from Phase 2) |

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

# 2. (Optional) Load the Phase 1 reference schema to explore it
mysql -u roomiematch -p roomiematch < docs/schema.sql
```

Phase 1 does **not** create Sequelize models or migrations; `docs/schema.sql` is a reference design. Phase 2 will introduce versioned migrations as the source of truth.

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

## Development commands

Run from the repository root:

| Command | What it does |
|---|---|
| `npm run dev:web` | Next.js dev server (Turbopack) on port 3000 |
| `npm run dev:api` | API with `tsx watch` on port 4000 (loads `apps/api/.env` if present) |
| `npm run lint` | ESLint for web and API |
| `npm run typecheck` | `tsc --noEmit` for web (after `next typegen`) and API |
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
| [Database design](docs/DATABASE_DESIGN.md) | 18 tables, ER diagram, indexes, sensitive data rules |
| [API conventions](docs/API_CONVENTIONS.md) | Envelope, errors, pagination, auth, rate limits |
| [Design system](docs/DESIGN_SYSTEM.md) | Colour, type, spacing, motion, components, accessibility |

## Roadmap

| Phase | Scope |
|---|---|
| **1 ✅** | Docs, DB design, design system, landing page, API foundation |
| 2 | Phone OTP auth (JWT), profiles, lifestyle profile & preferences, photo uploads, migrations |
| 3 | Discovery feed, compatibility scoring, like/pass, matches, report & block, admin moderation, Redis |
| 4 | Real-time chat (Socket.IO), notifications |
| 5 | ID verification partner, meeting scheduler, post-meeting decisions |
| 6 | Room listings & images, listing managers |
| 7 | Razorpay: premium subscriptions, featured & verified listings |

## Honesty notes

- The roommate cards on the landing page are **fictional demo profiles** with illustrated avatars; their match scores are examples.
- Trust & safety features (phone/ID verification, verified listings, safe meetings, report/block) are presented as **planned**, not live.
- Contact email and social links in `apps/web/src/lib/site-config.ts` are placeholders to replace before launch.
