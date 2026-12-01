# RoomieMatch — Database Design

**Engine:** MySQL 8.0.17+ (InnoDB, `utf8mb4` / `utf8mb4_0900_ai_ci`) · **ORM:** Sequelize 6 · **Migrations:** Umzug

| Scope | Source of truth | Status |
|---|---|---|
| Phase 2 tables: `users`, `user_profiles`, `user_locations`, `lifestyle_profiles`, `lifestyle_preferences`, `refresh_tokens` | Versioned migrations in [`apps/api/src/database/migrations`](../apps/api/src/database/migrations) | ✅ Implemented, migrated, tested |
| Phase 3–7 tables: listings, likes, matches, chat, verification, meetings, reports, subscriptions, payments | [`docs/schema.sql`](./schema.sql) (design only) | ⏳ Each becomes a migration when its phase starts |

`schema.sql` has been validated by loading it on top of a freshly migrated database (19 tables in total, including the two migration-tracking tables).

---

## 1. Design principles

| Decision | Rationale |
|---|---|
| `BIGINT UNSIGNED` surrogate keys | Headroom for likes/messages volume. |
| `public_id CHAR(36)` UUID on `users` (and `room_listings` later) | The API and JWT `sub` expose UUIDs only, never sequential IDs (prevents enumeration). |
| `ENUM` for small, stable value sets | Compact, self-documenting, DB-enforced. Values mirror `apps/api/src/constants/lifestyle.ts`; migrations keep frozen copies. |
| Locations as **slugs validated in code** (`city` + `preferred_localities` JSON array) | Simple for launch and easy to add cities (`src/config/locations.ts`, no migration). A **multi-valued index** keeps "lives/wants to live in X" queries indexed. Replaces the Phase 1 `cities`/`localities` reference tables. |
| `JSON` only where shape genuinely varies (`preference_value`, `preferred_localities`, `hobbies`; later `amenities`, payment `metadata`) | Avoids an EAV explosion while filterable columns stay typed. CHECK constraints guarantee JSON arrays where arrays are expected. |
| Soft delete (`deleted_at`) on `users` (later `room_listings`, `chat_messages`) | Recoverability and moderation evidence. Profile data hangs off the user row. |
| Timestamps on every table (`created_at`, `updated_at`) in **UTC** | Sequelize `underscored: true` maps them to `createdAt` / `updatedAt`. |
| **Money:** budgets and rents in **whole rupees** (`INT UNSIGNED`); payments (Phase 7) in **integer paise** | Rents are quoted in rupees; payment gateways work in paise. No floating point anywhere. |
| FK delete rules | User-owned data (profile, location, lifestyle, preferences, refresh tokens) **cascades** with the user. Future interaction/audit data (likes, matches, messages, reports, payments) is **restricted**; accounts are soft-deleted and anonymised instead. |
| `CHECK` constraints for invariants | Age 18–99, `budget_min ≤ budget_max`, completion ≤ 100, JSON arrays, coordinate ranges; later: no self-likes, ordered match pairs, refunds ≤ amount. |
| Secrets never stored in plain text | bcrypt `password_hash`; refresh tokens stored as SHA-256 hashes. |
| **No identity documents as profile fields** | See [§5 Sensitive data](#5-sensitive-data-handling). |

## 2. Entity-relationship diagram

```mermaid
erDiagram
  USERS ||--|| USER_PROFILES : has
  USERS ||--o| USER_LOCATIONS : "wants to live in"
  USERS ||--o| LIFESTYLE_PROFILES : "describes self"
  USERS ||--o{ LIFESTYLE_PREFERENCES : "wants in roommate"
  USERS ||--o{ REFRESH_TOKENS : "has sessions"

  USERS ||--o{ USER_LIKES : "likes (liker)"
  USERS ||--o{ USER_LIKES : "is liked"
  USERS ||--o{ MATCHES : "user_low"
  USERS ||--o{ MATCHES : "user_high"
  MATCHES ||--o| CHAT_ROOMS : opens
  CHAT_ROOMS ||--o{ CHAT_MESSAGES : contains
  USERS ||--o{ CHAT_MESSAGES : sends
  MATCHES ||--o{ MEETING_SCHEDULES : schedules
  ROOM_LISTINGS |o--o{ MEETING_SCHEDULES : "visited in"

  USERS ||--o{ ROOM_LISTINGS : owns
  ROOM_LISTINGS ||--o{ LISTING_IMAGES : has

  USERS ||--o{ VERIFICATIONS : undergoes
  ROOM_LISTINGS |o--o{ VERIFICATIONS : "ownership check"

  USERS ||--o{ USER_REPORTS : files
  USERS |o--o{ USER_REPORTS : "is reported"
  ROOM_LISTINGS |o--o{ USER_REPORTS : "is reported"
  CHAT_MESSAGES |o--o{ USER_REPORTS : "is reported"

  USERS ||--o{ SUBSCRIPTIONS : subscribes
  USERS ||--o{ PAYMENTS : pays
  SUBSCRIPTIONS |o--o{ PAYMENTS : "billed by"
  ROOM_LISTINGS |o--o{ PAYMENTS : "featured / verified"

  USERS {
    bigint id PK
    char36 public_id UK
    varchar full_name
    varchar email UK
    varchar phone UK "nullable, E.164"
    varchar password_hash "bcrypt"
    enum role
    enum account_status
    bool is_email_verified
    bool is_phone_verified
    datetime deleted_at
  }
  USER_PROFILES {
    bigint id PK
    bigint user_id FK,UK
    tinyint age
    enum gender
    varchar occupation
    enum food_preference
    date move_in_date
    enum room_requirement
    int budget_min "rupees"
    int budget_max "rupees"
    tinyint profile_completion_percentage
  }
  USER_LOCATIONS {
    bigint id PK
    bigint user_id FK,UK
    varchar city "slug"
    json preferred_localities "multi-valued index"
    decimal latitude
    decimal longitude
  }
  LIFESTYLE_PROFILES {
    bigint id PK
    bigint user_id FK,UK
    time sleep_time
    time wakeup_time
    enum cleaning_frequency
    enum smoking_habit
    enum drinking_habit
    enum work_mode
    json hobbies
  }
  LIFESTYLE_PREFERENCES {
    bigint id PK
    bigint user_id FK
    enum preference_key
    json preference_value
    enum importance_level
    bool is_non_negotiable
  }
  REFRESH_TOKENS {
    bigint id PK
    bigint user_id FK
    char64 token_hash UK
    char36 family_id
    datetime expires_at
    datetime revoked_at
  }
  ROOM_LISTINGS {
    bigint id PK
    char36 public_id UK
    bigint owner_user_id FK
    varchar city
    varchar locality
    int monthly_rent
    enum status
  }
  LISTING_IMAGES {
    bigint id PK
    bigint listing_id FK
  }
  USER_LIKES {
    bigint id PK
    bigint liker_user_id FK
    bigint liked_user_id FK
    enum action
  }
  MATCHES {
    bigint id PK
    bigint user_low_id FK
    bigint user_high_id FK
    enum status
  }
  CHAT_ROOMS {
    bigint id PK
    bigint match_id FK,UK
  }
  CHAT_MESSAGES {
    bigint id PK
    bigint chat_room_id FK
    bigint sender_user_id FK
  }
  VERIFICATIONS {
    bigint id PK
    bigint user_id FK
    enum status
  }
  MEETING_SCHEDULES {
    bigint id PK
    bigint match_id FK
    datetime scheduled_at
  }
  USER_REPORTS {
    bigint id PK
    bigint reporter_user_id FK
    enum status
  }
  SUBSCRIPTIONS {
    bigint id PK
    bigint user_id FK
    enum status
  }
  PAYMENTS {
    bigint id PK
    bigint user_id FK
    int amount_paise
  }
```

## 3. Lifestyle model: profiles vs. preferences

The core of RoomieMatch is the split between **who I am** and **who I want to live with**.

| Table | Answers | Shape |
|---|---|---|
| `lifestyle_profiles` | "How do *I* live?" | One row per user, one **typed column** per dimension (fast SQL filtering and indexing). |
| `lifestyle_preferences` | "What do I want from a roommate, and how much does it matter?" | One row per (user, dimension) with a `JSON` value, an **importance level** and a **non-negotiable** flag. |

Each preference carries two independent signals:

| Column | Values | Meaning in Phase 3 matching |
|---|---|---|
| `importance_level` | `flexible`, `important` (default), `very_important` | Weight in the compatibility score (planned ×1 / ×2 / ×3). |
| `is_non_negotiable` | `true` / `false` | **Hard filter**: candidates who don't satisfy it are excluded (checked in both directions). |

Example: a user who sleeps early, needs a smoke-free home, wants a tidy flat and is relaxed about guests:

| preference_key | preference_value | importance_level | is_non_negotiable |
|---|---|---|---|
| `sleep_time` | `"23:00"` | `very_important` | `true` |
| `cleaning_frequency` | `["daily","every_few_days"]` | `important` | `false` |
| `smoking_habit` | `"never"` | `very_important` | `true` |
| `guest_frequency` | `"occasionally"` | `flexible` | `false` |
| `roommate_age_range` | `{"min":22,"max":30}` | `important` | `false` |

`preference_value` is JSON so a key can hold a single value, a list of acceptable values, or a range. The API validates each key's value shape with a per-key zod schema (`PREFERENCE_VALUE_SCHEMAS` in `lifestyle.validator.ts`), so the database never receives an unknown shape. `UNIQUE (user_id, preference_key)` guarantees one preference per dimension.

Supported keys: `sleep_time`, `wakeup_time`, `cleaning_frequency`, `smoking_habit`, `drinking_habit`, `work_mode`, `guest_frequency`, `party_frequency`, `noise_preference`, `pet_preference`, `privacy_preference`, `temperature_preference`, `food_preference`, `roommate_gender`, `roommate_age_range`.

## 4. Table specifications

Legend: **Key:** PK primary, FK foreign, UK unique. **Null:** ✓ nullable, ✗ NOT NULL. Every table has `created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP` and `updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`; these are omitted below.

### Phase 2 (implemented: migrations `20261201000100`–`20261201000600`)

### 4.1 `users`

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | | Internal only |
| public_id | CHAR(36) | UK | ✗ | `UUID()` (app also sets UUIDv4) | Exposed via API / JWT `sub` |
| full_name | VARCHAR(100) | | ✗ | | |
| email | VARCHAR(254) | UK | ✗ | | Stored lower-case |
| phone | VARCHAR(16) | UK | ✓ | NULL | E.164 `+919876543210`; unique when present |
| password_hash | VARCHAR(255) | | ✗ | | bcrypt; excluded by the model's default scope |
| role | ENUM('user','listing_manager','admin') | | ✗ | 'user' | Not settable via API |
| account_status | ENUM('active','suspended','deactivated') | | ✗ | 'active' | Non-active users can't log in or use tokens |
| is_email_verified | BOOLEAN | | ✗ | FALSE | |
| is_phone_verified | BOOLEAN | | ✗ | FALSE | |
| last_login_at | DATETIME | | ✓ | NULL | |
| deleted_at | DATETIME | | ✓ | NULL | Soft delete (Sequelize `paranoid`) |

Indexes: `uq_users_public_id`, `uq_users_email`, `uq_users_phone`, `idx_users_status`, `idx_users_deleted_at`.
Soft-deleted rows keep their email/phone until anonymised; registration checks include them.

### 4.2 `user_profiles` (1:1, created empty at registration)

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | | |
| user_id | BIGINT UNSIGNED | FK → users.id (CASCADE), UK | ✗ | | |
| profile_image | VARCHAR(500) | | ✓ | NULL | https URL (uploads in a later phase) |
| age | TINYINT UNSIGNED | | ✓ | NULL | `CHECK 18–99` |
| gender | ENUM('female','male','non_binary','prefer_not_to_say') | | ✓ | NULL | |
| occupation | VARCHAR(100) | | ✓ | NULL | |
| company_name | VARCHAR(120) | | ✓ | NULL | |
| bio | VARCHAR(500) | | ✓ | NULL | |
| food_preference | ENUM('vegetarian','eggetarian','non_vegetarian','vegan','jain','no_preference') | | ✓ | NULL | |
| move_in_date | DATE | | ✓ | NULL | |
| room_requirement | ENUM('looking_for_room','have_room','either') | | ✓ | NULL | |
| budget_min / budget_max | INT UNSIGNED | | ✓ | NULL | **Whole rupees per month**; `CHECK min ≤ max` |
| profile_completion_percentage | TINYINT UNSIGNED | | ✗ | 0 | Server-computed only; `CHECK ≤ 100` |

Indexes: `uq_user_profiles_user`, **`idx_user_profiles_budget (budget_min, budget_max)`**, `idx_user_profiles_move_in`, `idx_user_profiles_completion`.

### 4.3 `user_locations` (1:1)

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | | |
| user_id | BIGINT UNSIGNED | FK → users.id (CASCADE), UK | ✗ | | |
| city | VARCHAR(40) | | ✗ | | Slug, e.g. `mumbai` |
| preferred_localities | JSON | | ✗ | | Array of locality slugs; `CHECK JSON_TYPE = 'ARRAY'` |
| latitude / longitude | DECIMAL(9,6) | | ✓ | NULL | Range-checked |

Indexes: `uq_user_locations_user`, `idx_user_locations_city`, **`idx_user_locations_localities ((CAST(preferred_localities AS CHAR(40) ARRAY)))`**, a multi-valued index used by `'powai' MEMBER OF (preferred_localities)` and `JSON_OVERLAPS(...)` (verified with `EXPLAIN`).
1:1 for now; supporting several cities per user later means dropping the unique key and adding a `location_type`.

### 4.4 `lifestyle_profiles` (1:1)

| Column | Type | Key | Null | Default |
|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | |
| user_id | BIGINT UNSIGNED | FK → users.id (CASCADE), UK | ✗ | |
| sleep_time / wakeup_time | TIME | | ✓ | NULL |
| cleaning_frequency | ENUM('daily','every_few_days','weekly','rarely') | | ✓ | NULL |
| smoking_habit | ENUM('never','outside_only','occasionally','regularly') | | ✓ | NULL |
| drinking_habit | ENUM('never','occasionally','socially','regularly') | | ✓ | NULL |
| work_mode | ENUM('office','hybrid','remote','night_shift','student','irregular') | | ✓ | NULL |
| guest_frequency / party_frequency | ENUM('never','rarely','occasionally','often') | | ✓ | NULL |
| noise_preference | ENUM('quiet','moderate','lively') | | ✓ | NULL |
| pet_preference | ENUM('have_pets','love_pets','ok_with_pets','no_pets','allergic') | | ✓ | NULL |
| privacy_preference | ENUM('very_private','balanced','social') | | ✓ | NULL |
| temperature_preference | ENUM('cool','moderate','warm','no_preference') | | ✓ | NULL |
| hobbies | JSON | | ✓ | NULL |

Indexes: `uq_lifestyle_profiles_user`, `idx_lifestyle_smoking_drinking (smoking_habit, drinking_habit)`, `idx_lifestyle_sleep (sleep_time)`. `CHECK` keeps `hobbies` an array.
Columns are nullable at the DB level; the API requires the 11 core answers on `POST /lifestyle`.

### 4.5 `lifestyle_preferences` (1:N)

| Column | Type | Key | Null | Default |
|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | |
| user_id | BIGINT UNSIGNED | FK → users.id (CASCADE) | ✗ | |
| preference_key | ENUM(15 keys, see §3) | | ✗ | |
| preference_value | JSON | | ✗ | |
| importance_level | ENUM('flexible','important','very_important') | | ✗ | 'important' |
| is_non_negotiable | BOOLEAN | | ✗ | FALSE |

Indexes: **`uq_lifestyle_preferences_user_key (user_id, preference_key)`**, `idx_lifestyle_preferences_key_nonneg (preference_key, is_non_negotiable)`.
ENUM columns sort by definition order, so `ORDER BY preference_key` returns questionnaire order.

### 4.6 `refresh_tokens`

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | | |
| user_id | BIGINT UNSIGNED | FK → users.id (CASCADE) | ✗ | | |
| token_hash | CHAR(64) | UK | ✗ | | SHA-256 of the opaque token; the raw token is never stored |
| family_id | CHAR(36) | | ✗ | | One login session; all rotations share it |
| expires_at | DATETIME | | ✗ | | |
| revoked_at | DATETIME | | ✓ | NULL | Set on rotation, logout or reuse detection |
| replaced_by_token_id | BIGINT UNSIGNED | | ✓ | NULL | Rotation chain |
| created_by_ip | VARCHAR(45) | | ✓ | NULL | |
| user_agent | VARCHAR(255) | | ✓ | NULL | |

Indexes: `uq_refresh_tokens_hash`, `idx_refresh_tokens_family`, `idx_refresh_tokens_user (user_id, revoked_at)`, `idx_refresh_tokens_expires` (for a future cleanup job).
Reuse of a revoked token revokes every token in its family.

### Phase 3–7 (design only: `docs/schema.sql`)

### 4.7 `room_listings` *(future: Phase 6)*

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | | |
| public_id | CHAR(36) | UK | ✗ | `UUID()` | |
| owner_user_id | BIGINT UNSIGNED | FK → users.id | ✗ | | User or listing manager |
| city / locality | VARCHAR(40) | | ✗ / ✓ | | Slugs validated against `src/config/locations.ts` |
| title | VARCHAR(150) | | ✗ | | |
| description | TEXT | | ✓ | NULL | |
| listing_type | ENUM('room_in_shared_flat','entire_flat') | | ✗ | | |
| bhk | TINYINT UNSIGNED | | ✗ | | |
| rooms_available | TINYINT UNSIGNED | | ✗ | 1 | |
| monthly_rent | INT UNSIGNED | | ✗ | | ₹ |
| security_deposit / maintenance_monthly | INT UNSIGNED | | ✓ | NULL | ₹ |
| furnishing | ENUM('unfurnished','semi_furnished','fully_furnished') | | ✗ | 'semi_furnished' | |
| available_from | DATE | | ✗ | | |
| preferred_tenant_gender | ENUM('female','male','any') | | ✗ | 'any' | |
| address_line | VARCHAR(255) | | ✓ | NULL | **Private**, never in public API |
| latitude / longitude | DECIMAL(9,6) | | ✓ | NULL | Fuzzed before display |
| amenities | JSON | | ✓ | NULL | `["wifi","ac","washing_machine"]` |
| status | ENUM('draft','pending_review','active','paused','rented','rejected') | | ✗ | 'draft' | |
| is_verified / verified_at | BOOLEAN / DATETIME | | ✗ / ✓ | FALSE / NULL | |
| is_featured / featured_until | BOOLEAN / DATETIME | | ✗ / ✓ | FALSE / NULL | Paid boost |
| deleted_at | DATETIME | | ✓ | NULL | Soft delete |

Indexes: `uq_room_listings_public_id`, **`idx_room_listings_search (status, city, locality, monthly_rent)`**, `idx_room_listings_featured (status, is_featured, featured_until)`, `idx_room_listings_available (status, available_from)`, `idx_room_listings_owner (owner_user_id)`.

### 4.8 `listing_images`

| Column | Type | Key | Null | Default |
|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | |
| listing_id | BIGINT UNSIGNED | FK → room_listings.id (CASCADE) | ✗ | |
| storage_key | VARCHAR(255) | UK | ✗ | |
| url | VARCHAR(500) | | ✗ | |
| width / height | SMALLINT UNSIGNED | | ✓ | NULL |
| sort_order | TINYINT UNSIGNED | | ✗ | 0 |
| is_cover | BOOLEAN | | ✗ | FALSE |

Indexes: `uq_listing_images_key (storage_key)`, `idx_listing_images_order (listing_id, sort_order)`.

### 4.9 `user_likes`

| Column | Type | Key | Null | Default |
|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | |
| liker_user_id | BIGINT UNSIGNED | FK → users.id | ✗ | |
| liked_user_id | BIGINT UNSIGNED | FK → users.id | ✗ | |
| action | ENUM('like','pass') | | ✗ | |

Indexes: `uq_user_likes_pair (liker_user_id, liked_user_id)` (idempotent swipes; also excludes already-seen candidates), `idx_user_likes_incoming (liked_user_id, action, created_at)` ("who liked me").
Constraint: `CHECK (liker_user_id <> liked_user_id)`.

### 4.10 `matches`

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | | |
| user_low_id | BIGINT UNSIGNED | FK → users.id | ✗ | | Smaller user id |
| user_high_id | BIGINT UNSIGNED | FK → users.id | ✗ | | Larger user id |
| status | ENUM('active','unmatched','blocked') | | ✗ | 'active' | |
| compatibility_score | TINYINT UNSIGNED | | ✓ | NULL | Snapshot 0–100 |
| matched_at | DATETIME | | ✗ | CURRENT_TIMESTAMP | |
| ended_at | DATETIME | | ✓ | NULL | |
| ended_by_user_id | BIGINT UNSIGNED | FK → users.id | ✓ | NULL | |

Indexes: **`uq_matches_pair (user_low_id, user_high_id)`** + `CHECK (user_low_id < user_high_id)` — storing the pair in canonical order makes duplicate matches impossible even under concurrent mutual likes. `idx_matches_low_status`, `idx_matches_high_status` for "my matches".

### 4.11 `chat_rooms`

| Column | Type | Key | Null | Default |
|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | |
| match_id | BIGINT UNSIGNED | FK → matches.id, UK | ✗ | |
| status | ENUM('active','closed') | | ✗ | 'active' |
| last_message_at | DATETIME | | ✓ | NULL |

Indexes: `uq_chat_rooms_match (match_id)`, `idx_chat_rooms_last_message (last_message_at)`. Participants are derived from the match (1:1 chat). Group chats would add a `chat_room_members` table later.

### 4.12 `chat_messages`

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | | Cursor for pagination |
| chat_room_id | BIGINT UNSIGNED | FK → chat_rooms.id (CASCADE) | ✗ | | |
| sender_user_id | BIGINT UNSIGNED | FK → users.id | ✗ | | |
| message_type | ENUM('text','image','system','meeting_proposal') | | ✗ | 'text' | |
| body | TEXT | | ✓ | NULL | App limit 2,000 chars |
| attachment_url | VARCHAR(500) | | ✓ | NULL | |
| client_message_id | CHAR(36) | | ✓ | NULL | Idempotent retries |
| read_at | DATETIME | | ✓ | NULL | |
| deleted_at | DATETIME | | ✓ | NULL | Soft delete ("message removed") |

Indexes: **`idx_chat_messages_room_cursor (chat_room_id, id)`** (keyset pagination), `uq_chat_messages_client (sender_user_id, client_message_id)`.

### 4.13 `verifications`

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | | |
| user_id | BIGINT UNSIGNED | FK → users.id | ✗ | | |
| verification_type | ENUM('phone','email','government_id','selfie_liveness','employment','property_ownership') | | ✗ | | |
| status | ENUM('pending','in_review','verified','rejected','expired') | | ✗ | 'pending' | |
| provider | VARCHAR(50) | | ✓ | NULL | Vendor name |
| provider_reference | VARCHAR(120) | | ✓ | NULL | Vendor's case ID |
| document_type | ENUM('aadhaar','pan','passport','driving_licence','voter_id') | | ✓ | NULL | |
| document_masked | VARCHAR(20) | | ✓ | NULL | e.g. `XXXX-XXXX-1234` |
| document_fingerprint | CHAR(64) | | ✓ | NULL | HMAC-SHA256 (secret pepper) |
| listing_id | BIGINT UNSIGNED | FK → room_listings.id | ✓ | NULL | Property ownership |
| rejection_reason | VARCHAR(255) | | ✓ | NULL | |
| reviewed_by_user_id | BIGINT UNSIGNED | FK → users.id | ✓ | NULL | Admin |
| verified_at / expires_at | DATETIME | | ✓ | NULL | |

Indexes: `uq_verifications_provider_ref (provider, provider_reference)`, `idx_verifications_user_type (user_id, verification_type, status)`, `idx_verifications_queue (status, created_at)`, `idx_verifications_fingerprint (document_fingerprint)` (one ID → one account).

### 4.14 `meeting_schedules`

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | | |
| match_id | BIGINT UNSIGNED | FK → matches.id | ✗ | | |
| proposed_by_user_id | BIGINT UNSIGNED | FK → users.id | ✗ | | |
| meeting_type | ENUM('video_call','in_person_public','property_visit') | | ✗ | | |
| listing_id | BIGINT UNSIGNED | FK → room_listings.id | ✓ | NULL | |
| scheduled_at | DATETIME | | ✗ | | UTC |
| duration_minutes | SMALLINT UNSIGNED | | ✗ | 30 | |
| location_name / location_notes | VARCHAR(150) / VARCHAR(255) | | ✓ | NULL | |
| status | ENUM('proposed','accepted','declined','cancelled','completed') | | ✗ | 'proposed' | |
| responded_at | DATETIME | | ✓ | NULL | |
| cancelled_by_user_id | BIGINT UNSIGNED | FK → users.id | ✓ | NULL | |
| proposer_decision / invitee_decision | ENUM('yes','no','undecided') | | ✓ | NULL | Journey step 14 |

Indexes: `idx_meetings_match_time (match_id, scheduled_at)`, `idx_meetings_status_time (status, scheduled_at)` (reminder jobs).

### 4.15 `user_reports`

| Column | Type | Key | Null | Default |
|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | |
| reporter_user_id | BIGINT UNSIGNED | FK → users.id | ✗ | |
| reported_user_id | BIGINT UNSIGNED | FK → users.id | ✓ | NULL |
| reported_listing_id | BIGINT UNSIGNED | FK → room_listings.id | ✓ | NULL |
| reported_message_id | BIGINT UNSIGNED | FK → chat_messages.id | ✓ | NULL |
| reason | ENUM('fake_profile','harassment','inappropriate_content','scam_or_fraud','safety_concern','spam','other') | | ✗ | |
| details | TEXT | | ✓ | NULL |
| status | ENUM('open','under_review','action_taken','dismissed') | | ✗ | 'open' |
| reviewed_by_user_id | BIGINT UNSIGNED | FK → users.id | ✓ | NULL |
| resolution_notes | TEXT | | ✓ | NULL |
| resolved_at | DATETIME | | ✓ | NULL |

Indexes: `idx_user_reports_queue (status, created_at)`, `idx_user_reports_reported_user`, `idx_user_reports_reporter`.
Constraint: at least one of the three `reported_*` columns must be set.

### 4.16 `subscriptions` *(future: Phase 7)*

| Column | Type | Key | Null | Default |
|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | |
| user_id | BIGINT UNSIGNED | FK → users.id | ✗ | |
| plan_code | VARCHAR(40) | | ✗ | |
| status | ENUM('created','active','past_due','cancelled','expired') | | ✗ | 'created' |
| provider | ENUM('razorpay') | | ✗ | 'razorpay' |
| provider_subscription_id | VARCHAR(64) | | ✓ | NULL |
| current_period_start / current_period_end | DATETIME | | ✓ | NULL |
| cancel_at_period_end | BOOLEAN | | ✗ | FALSE |
| cancelled_at | DATETIME | | ✓ | NULL |

Indexes: `uq_subscriptions_provider_id (provider, provider_subscription_id)`, `idx_subscriptions_user_status`, `idx_subscriptions_renewal (status, current_period_end)`.
Plans are defined in application config for now; a `plans` table is added only when pricing needs to change without deploys.

### 4.17 `payments` *(future: Phase 7)*

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | | |
| user_id | BIGINT UNSIGNED | FK → users.id | ✗ | | |
| subscription_id | BIGINT UNSIGNED | FK → subscriptions.id | ✓ | NULL | |
| listing_id | BIGINT UNSIGNED | FK → room_listings.id | ✓ | NULL | |
| purpose | ENUM('subscription','featured_listing','verified_listing','assisted_matching') | | ✗ | | |
| amount_paise | INT UNSIGNED | | ✗ | | |
| currency | CHAR(3) | | ✗ | 'INR' | |
| status | ENUM('created','authorized','captured','failed','refunded','partially_refunded') | | ✗ | 'created' | |
| provider | ENUM('razorpay') | | ✗ | 'razorpay' | |
| provider_order_id | VARCHAR(64) | | ✗ | | |
| provider_payment_id | VARCHAR(64) | | ✓ | NULL | |
| refunded_amount_paise | INT UNSIGNED | | ✗ | 0 | `CHECK <= amount_paise` |
| failure_reason | VARCHAR(255) | | ✓ | NULL | |
| paid_at | DATETIME | | ✓ | NULL | |
| metadata | JSON | | ✓ | NULL | |

Indexes: `uq_payments_order (provider, provider_order_id)`, `uq_payments_payment (provider, provider_payment_id)` (webhook idempotency), `idx_payments_user_created`, `idx_payments_status`.
No card or UPI credentials are ever stored — Razorpay hosts checkout.

## 5. Sensitive data handling

| Data | Where it lives | Never stored |
|---|---|---|
| Passwords | `users.password_hash` (bcrypt, cost 12) | Plain text; never returned by the API |
| Refresh tokens | `refresh_tokens.token_hash` (SHA-256) | Raw token (only in the user's httpOnly cookie) |
| Government ID number & images *(Phase 5)* | Verification partner (regulated KYC vendor) | Full ID numbers (esp. Aadhaar), document images, OCR output; **not collected in Phase 2** |
| ID verification result *(Phase 5)* | `verifications` (status, provider_reference, masked value, keyed fingerprint) | — |
| Phone / email | `users` (unique; anonymised on deletion) | Shown to other users |
| Exact home address *(Phase 6)* | `room_listings.address_line` (private) | Exposed via public API |
| Payment instruments *(Phase 7)* | Razorpay | Card / UPI / bank details |
| Chat content *(Phase 4)* | `chat_messages` (encrypted at rest by the managed DB) | Used for ads |

Additional rules: least-privilege DB users per environment, TLS for all DB connections, encrypted backups, DPDP-compliant retention (e.g. purge soft-deleted accounts after 90 days, keep moderation evidence for the legally required period).

## 6. Key query patterns & supporting indexes

| Query | Index used |
|---|---|
| Login by email | `users.uq_users_email` |
| Resolve JWT subject | `users.uq_users_public_id` |
| Refresh-token lookup | `refresh_tokens.uq_refresh_tokens_hash` |
| Candidates who want a locality *(Phase 3)* | `user_locations.idx_user_locations_localities` (`MEMBER OF` / `JSON_OVERLAPS`) |
| Budget overlap (`a.min <= b.max AND b.min <= a.max`) *(Phase 3)* | `user_profiles.idx_user_profiles_budget` |
| Non-negotiable smoking/drinking filter *(Phase 3)* | `lifestyle_profiles.idx_lifestyle_smoking_drinking` |
| Users with a non-negotiable on key X *(Phase 3)* | `lifestyle_preferences.idx_lifestyle_preferences_key_nonneg` |
| Exclude already-swiped candidates *(Phase 3)* | `user_likes.uq_user_likes_pair` (anti-join) |
| "Who liked me" | `user_likes.idx_user_likes_incoming` |
| My matches | `matches.idx_matches_low_status` ∪ `idx_matches_high_status` |
| Chat history (keyset) | `chat_messages.idx_chat_messages_room_cursor` |
| Listing search by area and rent | `room_listings.idx_room_listings_search (status, city, locality, monthly_rent)` |
| Moderation queues | `user_reports.idx_user_reports_queue`, `verifications.idx_verifications_queue` |

## 7. Intentionally deferred

- `user_blocks` (blocker, blocked): added with report and block in Phase 3.
- `notifications`, `devices` (push tokens): Phase 4.
- `audit_logs` for admin actions: Phase 3.
- Email verification and password-reset token tables: when those flows are built.
- Spatial `POINT` columns + `SPATIAL INDEX`: only if radius search becomes a requirement.

## 8. Running it locally

```bash
cd apps/api
npm run db:migrate          # Phase 2 tables (source of truth)
npm run db:seed             # optional fictional demo users
# optional: explore the future-phase design on top (throwaway database only)
mysql -u roomiematch -p roomiematch < ../../docs/schema.sql
```

See [`apps/api/README.md`](../apps/api/README.md#database) for all migration and seeder commands.
