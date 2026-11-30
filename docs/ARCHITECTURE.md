# RoomieMatch — Architecture

## 1. Principles

1. **Modular monolith first.** One deployable API, split internally into domain modules with clear boundaries. No microservices until a module has a proven, independent scaling or ownership need.
2. **TypeScript end-to-end.** Shared mental model and safer refactors across web and API.
3. **Stateless API servers.** All state in MySQL / Redis / object storage so instances scale horizontally.
4. **Boring, managed infrastructure.** Vercel, Render, managed MySQL, managed Redis.
5. **Honest UI.** The frontend never fakes a capability the backend doesn't have.

## 2. System overview

```mermaid
flowchart TB
  subgraph Client
    B[Browser / mobile web]
  end

  subgraph Vercel
    W[Next.js 16 App Router<br/>apps/web]
  end

  subgraph Render
    A[Express API<br/>apps/api]
    S[Socket.IO gateway<br/>same process, Phase 4]
  end

  subgraph Data
    M[(MySQL 8<br/>managed)]
    R[(Redis<br/>Phase 3+)]
    O[(S3 / Cloudinary<br/>Phase 2+)]
  end

  subgraph External["External (future)"]
    SMS[SMS / OTP provider]
    KYC[ID verification partner]
    RZP[Razorpay]
  end

  B -->|HTML, RSC| W
  B -->|REST /api/v1, JSON| A
  B <-->|WebSocket| S
  A --> M
  A --> R
  S --> R
  A --> O
  A --> SMS
  A --> KYC
  A --> RZP
  RZP -->|webhooks| A
```

**Phase 1 implements:** the Next.js app (landing + static pages) and the Express API foundation (`/api/health`, `/api/health/db`, error handling, logging, Sequelize connection). Everything else in the diagram is planned.

## 3. Repository layout

npm workspaces monorepo:

```
roomiematch/
├── apps/
│   ├── web/                 # Next.js 16 (App Router) + Tailwind v4 + shadcn/ui
│   └── api/                 # Express 5 + Sequelize 6 + MySQL
├── docs/                    # Product, architecture, DB and design docs
│   └── schema.sql           # Reference DDL (validated on MySQL 9.7, targets MySQL 8.0.16+)
├── package.json             # Workspace root scripts
└── README.md
```

A shared `packages/` folder (e.g. `packages/types` for API contracts, `packages/config` for lint/tsconfig) will be introduced in Phase 2 once the first API contracts exist — not before, to avoid empty abstractions.

## 4. Frontend (`apps/web`)

```
src/
├── app/                     # Routes (App Router). Server Components by default.
│   ├── layout.tsx           # Fonts, global metadata, skip link
│   ├── page.tsx             # Landing page composition + JSON-LD
│   ├── opengraph-image.tsx  # Generated OG image
│   ├── icon.svg, robots.ts, sitemap.ts, not-found.tsx
│   └── about/ contact/ privacy/ terms/ login/ get-started/
├── components/
│   ├── ui/                  # shadcn/ui primitives (button, badge, card, accordion, sheet…)
│   ├── layout/              # Header, mobile nav, footer, logo, page shells
│   ├── landing/             # One file per landing section
│   ├── roommate/            # Roommate card, compatibility ring, lifestyle tag
│   └── motion/              # The single shared FadeIn animation wrapper
├── data/                    # Static content: demo profiles, FAQ, section copy
├── lib/                     # site-config, formatters, cn()
├── types/                   # Domain types (mirror DB enums, e.g. PreferenceImportance)
├── hooks/                   # (Phase 2+) custom hooks
└── styles/                  # (reserved) — tokens live in app/globals.css
```

Key decisions:
- **Server Components by default.** Only interactive pieces are client components: header (scroll state), mobile nav (sheet), hero visual and `FadeIn` (motion), accordion.
- **Content in `data/`.** Copy is separated from layout so it can be localised or moved to a CMS later.
- **Design tokens in CSS variables** (`globals.css`) mapped into Tailwind v4 `@theme`, so shadcn components inherit the brand automatically.
- **Cache Components + static prerendering.** Every Phase 1 route is static (`○`) and served from Vercel's edge.
- **No client-side data fetching yet.** From Phase 2, server actions / route handlers call the API with the session cookie; TanStack Query is considered only for highly interactive screens (discovery, chat).

## 5. Backend (`apps/api`)

```
src/
├── config/        env.ts (zod-validated), logger.ts (pino)
├── database/      sequelize.ts (instance, connect/check/disconnect)
├── middlewares/   request-id, not-found, error-handler (+ auth, rate-limit in Phase 2)
├── modules/       <domain>/{routes,controller,service,model,validator}.ts
│   └── health/    Phase 1 module
├── routes/        index.ts — mounts /api/health and /api/v1/*
├── utils/         AppError, response helpers
├── models/ controllers/ services/ validators/   cross-cutting code shared by modules
├── app.ts         Express app factory (testable without listening)
└── server.ts      Boot: connect DB → listen → graceful shutdown
```

### Request lifecycle

```mermaid
sequenceDiagram
  participant C as Client
  participant L as pino-http (+request id)
  participant H as helmet / cors / json
  participant R as Router → module controller
  participant S as Service
  participant DB as Sequelize / MySQL
  participant E as errorHandler

  C->>L: HTTP request
  L->>H: req.id, req.log
  H->>R: validated headers, parsed body
  R->>S: zod-validated input
  S->>DB: query / transaction
  DB-->>S: rows
  S-->>R: domain result
  R-->>C: { success: true, data }
  Note over R,E: any thrown AppError / ZodError / unknown error
  R-->>E: next(err)
  E-->>C: { success: false, error: { code, message, requestId } }
```

### Planned modules

| Module | Responsibility | Phase |
|---|---|---|
| `auth` | OTP request/verify, JWT access + refresh rotation, logout | 2 |
| `users` | Account settings, deactivation, DPDP data export/erasure | 2 |
| `profiles` | `user_profiles`, photos | 2 |
| `lifestyle` | `lifestyle_profiles`, `lifestyle_preferences` | 2 |
| `locations` | Cities, localities, `user_locations` | 2 |
| `discovery` | Candidate filtering + compatibility scoring + feed cache | 3 |
| `likes` / `matches` | Like/pass, mutual-match creation (transactional) | 3 |
| `safety` | Reports, blocks, moderation queue | 3 |
| `chat` | Chat rooms, messages, Socket.IO gateway | 4 |
| `verification` | Partner integration, webhooks | 5 |
| `meetings` | Meeting proposals and decisions | 5 |
| `listings` | Room listings + images | 6 |
| `billing` | Subscriptions, payments, Razorpay webhooks | 7 |

Rules: modules talk to each other through **service functions**, never by importing another module's models directly. Cross-module associations live in `src/models/index.ts`.

## 6. Matching approach (design only — Phase 3)

1. **Hard filter (SQL):** active + discoverable users in overlapping localities, overlapping budget (`a.min <= b.max AND b.min <= a.max`), move-in window, and both users' **non-negotiable** preferences satisfied (mutual).
2. **Score (application code):** for each remaining candidate, compare each dimension; weight `important = 3`, `flexible = 1`; time-based dimensions (sleep/wake) use distance in minutes with tolerance bands; normalise to 0–100.
3. **Rank & cache:** store the top N candidate IDs per user in Redis (sorted set) with a short TTL; recompute on profile/preference change.
4. **Explain:** return the top matching and conflicting dimensions with the score for transparency.

This scales comfortably to tens of thousands of users per city in MySQL; if needed later, precomputation moves to a background worker (BullMQ on Redis) — still inside the monolith.

## 7. Configuration & secrets

- Each app has a committed `.env.example`; real `.env` files are git-ignored.
- API env is parsed with **zod** at boot (`src/config/env.ts`); the process exits with a readable error if invalid.
- Production secrets live in Render / Vercel environment settings.

## 8. Logging & observability

- **pino** structured JSON logs (pretty-printed in development), `pino-http` access logs with a per-request `X-Request-Id` (incoming well-formed IDs are reused, otherwise a UUID is generated and echoed back).
- Sensitive headers (`authorization`, `cookie`) and `password`/`token` fields are redacted.
- `/api/health` is excluded from access logs to avoid noise from uptime checks.
- Phase 2: Sentry for web + API errors; Render metrics; slow-query logging on MySQL.

## 9. Error model

- Services throw `AppError(status, code, message, details?)`.
- `ZodError` → `422 VALIDATION_ERROR` with field paths.
- Malformed JSON → `400 BAD_REQUEST`; body too large → `413`.
- Unknown errors → `500 INTERNAL_ERROR` (message hidden in production), logged with stack and request ID.
- See [API_CONVENTIONS.md](./API_CONVENTIONS.md) for the response envelope.

## 10. Future infrastructure placement

| Component | Purpose | Where it lives | Phase |
|---|---|---|---|
| Redis | OTP throttling, rate limits, refresh-token denylist, discovery cache, Socket.IO adapter, BullMQ jobs | Render Key Value / Upstash | 3 |
| Socket.IO | Real-time chat, typing, read receipts | Same API process (`/socket.io`), Redis adapter for multi-instance | 4 |
| JWT | Short-lived access (15 min) + rotating refresh (30 days) in httpOnly cookies | `auth` module | 2 |
| S3 / Cloudinary | Profile photos and listing images via signed direct uploads | `uploads` helper + `listing_images` | 2 / 6 |
| Razorpay | Orders, subscriptions, webhooks (signature verified) | `billing` module | 7 |

## 11. Deployment

| Piece | Platform | Notes |
|---|---|---|
| Web | **Vercel** | Root directory `apps/web`; `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_URL`. |
| API | **Render** (Web Service) | Root `apps/api`; build `npm ci && npm run build`; start `npm start`; health check path `/api/health`. Region: Singapore (closest to Mumbai) or Mumbai when available. |
| Database | **Managed MySQL 8** (e.g. AWS RDS ap-south-1, Aiven, DigitalOcean BLR) | TLS required (`DB_SSL=true`, `DB_SSL_REJECT_UNAUTHORIZED=true`, `DB_SSL_CA`). Daily backups + PITR. Data stored in India for DPDP comfort. |
| Migrations | `sequelize-cli` / Umzug | Run as a Render pre-deploy command from Phase 2. |

## 12. Multi-city extensibility

- `cities` and `localities` are reference tables; launching a city = inserting rows and flipping `cities.is_active`.
- Users can hold multiple `user_locations` (preferred / current / work).
- All discovery queries are city-scoped first, which also gives a natural sharding key if ever needed.
- Copy references `siteConfig.launchCity` / `launchAreas` rather than hard-coding Mumbai in components.
- Thane and Navi Mumbai are modelled as localities of the Mumbai launch region (MMR) for simplicity; they can be split into their own `cities` rows later without schema changes.
