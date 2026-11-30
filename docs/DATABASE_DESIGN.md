# RoomieMatch — Database Design

**Engine:** MySQL 8.0.16+ (InnoDB, `utf8mb4` / `utf8mb4_0900_ai_ci`) · **ORM:** Sequelize 6
**Executable DDL:** [`docs/schema.sql`](./schema.sql) — validated by loading it into a clean MySQL instance (18 tables created, seed rows inserted, CHECK / UNIQUE / FK constraints exercised).

> Phase 1 delivers the **design only**. No models or migrations are created yet; Phase 2 converts this design into versioned Sequelize migrations.

---

## 1. Design principles

| Decision | Rationale |
|---|---|
| `BIGINT UNSIGNED` surrogate keys on user-generated tables; `INT UNSIGNED` on small reference tables | Headroom for likes/messages volume; smaller keys where growth is bounded. |
| `public_id CHAR(36) DEFAULT (UUID())` on `users`, `room_listings` | API exposes UUIDs, never sequential IDs (prevents enumeration). |
| `ENUM` for small, stable value sets | Compact, self-documenting, DB-enforced. Adding a value is a cheap metadata migration when appended. |
| Reference tables (`cities`, `localities`) for location | Values grow over time and carry attributes (state, coordinates, active flag) — needed for multi-city expansion. |
| `JSON` only where shape genuinely varies (`preferred_value`, `hobbies`, `amenities`, payment `metadata`) | Avoids EAV explosion while keeping filterable columns typed. |
| Soft delete (`deleted_at`) on `users`, `user_profiles`, `room_listings`, `chat_messages` | Recoverability, moderation evidence and audit. Other tables are either append-only or hard-deleted with their parent. |
| Timestamps on every table (`created_at`, `updated_at`) in **UTC** | Converted to IST at the edges. Sequelize `underscored: true` matches the column names. |
| Money: rents/budgets in whole **rupees** (`INT UNSIGNED`); payments in **paise** | Rents are quoted in rupees; payment gateways work in paise. No floating point. |
| FK delete rules | User-owned profile data (`user_profiles`, `lifestyle_*`, `user_locations`) **cascades** with the user. Interaction/audit data (likes, matches, messages, reports, payments) is **restricted** — accounts are soft-deleted and anonymised instead of hard-deleted. |
| `CHECK` constraints for invariants | No self-likes, ordered match pairs, valid budget ranges, report must have a target, refunds ≤ amount. |
| **No identity documents as profile fields** | See [§5 Sensitive data](#5-sensitive-data-handling). |

## 2. Entity-relationship diagram

```mermaid
erDiagram
  CITIES ||--o{ LOCALITIES : contains
  CITIES ||--o{ USER_LOCATIONS : "referenced by"
  LOCALITIES |o--o{ USER_LOCATIONS : "referenced by"
  CITIES ||--o{ ROOM_LISTINGS : "located in"
  LOCALITIES |o--o{ ROOM_LISTINGS : "located in"

  USERS ||--|| USER_PROFILES : has
  USERS ||--o| LIFESTYLE_PROFILES : "describes self"
  USERS ||--o{ LIFESTYLE_PREFERENCES : "wants in roommate"
  USERS ||--o{ USER_LOCATIONS : "prefers / lives / works"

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
    varchar phone_e164 UK
    varchar email UK
    enum role
    enum status
    datetime deleted_at
  }
  USER_PROFILES {
    bigint id PK
    bigint user_id FK,UK
    varchar first_name
    enum gender
    int budget_min
    int budget_max
    date move_in_date
    bool is_discoverable
  }
  LIFESTYLE_PROFILES {
    bigint id PK
    bigint user_id FK,UK
    time sleep_time
    time wake_time
    enum cleaning_frequency
    enum smoking
    enum diet
    json hobbies
  }
  LIFESTYLE_PREFERENCES {
    bigint id PK
    bigint user_id FK
    enum preference_key
    json preferred_value
    enum importance
  }
  USER_LOCATIONS {
    bigint id PK
    bigint user_id FK
    int city_id FK
    int locality_id FK
    enum location_type
  }
  CITIES {
    int id PK
    varchar slug UK
    bool is_active
  }
  LOCALITIES {
    int id PK
    int city_id FK
    varchar slug
  }
  ROOM_LISTINGS {
    bigint id PK
    char36 public_id UK
    bigint owner_user_id FK
    int monthly_rent
    enum status
    bool is_verified
    bool is_featured
  }
  LISTING_IMAGES {
    bigint id PK
    bigint listing_id FK
    varchar storage_key UK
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
    tinyint compatibility_score
  }
  CHAT_ROOMS {
    bigint id PK
    bigint match_id FK,UK
    datetime last_message_at
  }
  CHAT_MESSAGES {
    bigint id PK
    bigint chat_room_id FK
    bigint sender_user_id FK
    text body
    datetime read_at
  }
  VERIFICATIONS {
    bigint id PK
    bigint user_id FK
    enum verification_type
    enum status
    varchar provider_reference
  }
  MEETING_SCHEDULES {
    bigint id PK
    bigint match_id FK
    enum meeting_type
    datetime scheduled_at
    enum status
  }
  USER_REPORTS {
    bigint id PK
    bigint reporter_user_id FK
    enum reason
    enum status
  }
  SUBSCRIPTIONS {
    bigint id PK
    bigint user_id FK
    varchar plan_code
    enum status
  }
  PAYMENTS {
    bigint id PK
    bigint user_id FK
    int amount_paise
    enum status
    varchar provider_order_id UK
  }
```

## 3. Lifestyle model — profiles vs. preferences

The core of RoomieMatch is the split between **who I am** and **who I want to live with**.

| Table | Answers | Shape |
|---|---|---|
| `lifestyle_profiles` | "How do *I* live?" | One row per user, one **typed column** per dimension (fast SQL filtering & indexing). |
| `lifestyle_preferences` | "What do I want from a roommate, and how much does it matter?" | One row per (user, dimension) with a `JSON` value and an **importance** level. |

**Importance levels** (`lifestyle_preferences.importance`):

| Value | Meaning in matching |
|---|---|
| `flexible` | Low weight (×1) in the compatibility score. |
| `important` | High weight (×3) in the score. |
| `non_negotiable` | **Hard filter** — candidates who don't satisfy it are excluded (checked in both directions). |

Example — a user who sleeps early, wants a smoke-free home, a daily-clean flat, and is relaxed about guests:

| preference_key | preferred_value | importance |
|---|---|---|
| `sleep_time` | `"23:00"` | `important` |
| `cleaning_frequency` | `"daily"` | `important` |
| `smoking` | `"never"` | `non_negotiable` |
| `guests_frequency` | `"occasionally"` | `flexible` |
| `diet` | `["vegetarian","vegan"]` | `flexible` |
| `roommate_age_range` | `{"min":22,"max":30}` | `important` |

`preferred_value` is JSON so a dimension can hold a single value, a set, or a range. The API validates each key's value shape with a zod schema registry (Phase 2), so the database never receives an unknown shape. `UNIQUE (user_id, preference_key)` guarantees one preference per dimension.

## 4. Table specifications

Legend — **Key:** PK primary, FK foreign, UK unique. **Null:** ✓ nullable, ✗ NOT NULL. Every table has `created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP` and `updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`; these are omitted from the column lists below for brevity.

### 4.1 `cities` (reference)

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | INT UNSIGNED AUTO_INCREMENT | PK | ✗ | | |
| name | VARCHAR(80) | | ✗ | | "Mumbai" |
| state | VARCHAR(80) | | ✗ | | "Maharashtra" |
| slug | VARCHAR(80) | UK | ✗ | | URL-safe |
| is_active | BOOLEAN | | ✗ | FALSE | City launched? |

Indexes: `uq_cities_slug (slug)`, `idx_cities_active (is_active)`.

### 4.2 `localities` (reference)

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | INT UNSIGNED AUTO_INCREMENT | PK | ✗ | | |
| city_id | INT UNSIGNED | FK → cities.id | ✗ | | |
| name | VARCHAR(100) | | ✗ | | "Powai" |
| slug | VARCHAR(100) | | ✗ | | |
| latitude / longitude | DECIMAL(9,6) | | ✓ | NULL | Centroid for distance hints |
| is_active | BOOLEAN | | ✗ | TRUE | |

Indexes: `uq_localities_city_slug (city_id, slug)`.
Seeded: Mumbai → Andheri, Powai, Bandra, Thane, Navi Mumbai.

### 4.3 `users`

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | | Internal only |
| public_id | CHAR(36) | UK | ✗ | `UUID()` | Exposed via API |
| phone_e164 | VARCHAR(16) | UK | ✓ | NULL | `+919876543210`; primary login |
| email | VARCHAR(255) | UK | ✓ | NULL | Optional |
| password_hash | VARCHAR(255) | | ✓ | NULL | Reserved (OTP-first; admin password login) |
| role | ENUM('user','listing_manager','admin') | | ✗ | 'user' | |
| status | ENUM('pending','active','suspended','deactivated') | | ✗ | 'pending' | |
| phone_verified_at | DATETIME | | ✓ | NULL | |
| email_verified_at | DATETIME | | ✓ | NULL | |
| last_active_at | DATETIME | | ✓ | NULL | Discovery recency |
| deleted_at | DATETIME | | ✓ | NULL | Soft delete |

Indexes: `uq_users_public_id`, `uq_users_phone`, `uq_users_email`, `idx_users_role_status (role, status)`, `idx_users_last_active (last_active_at)`.
On account deletion, `phone_e164` and `email` are set to `NULL` (anonymised) so the unique keys don't block re-registration.

### 4.4 `user_profiles` (1:1 with users)

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | | |
| user_id | BIGINT UNSIGNED | FK → users.id (CASCADE), UK | ✗ | | |
| first_name | VARCHAR(60) | | ✗ | | |
| last_name | VARCHAR(60) | | ✓ | NULL | Not shown publicly by default |
| date_of_birth | DATE | | ✓ | NULL | Age derived; DOB not shown |
| gender | ENUM('female','male','non_binary','prefer_not_to_say') | | ✓ | NULL | |
| occupation_type | ENUM('working_professional','student','self_employed','other') | | ✓ | NULL | |
| occupation_title | VARCHAR(100) | | ✓ | NULL | |
| company_or_college | VARCHAR(120) | | ✓ | NULL | |
| bio | VARCHAR(500) | | ✓ | NULL | |
| avatar_url | VARCHAR(500) | | ✓ | NULL | CDN URL |
| budget_min / budget_max | INT UNSIGNED | | ✓ | NULL | ₹/month; `CHECK min <= max` |
| move_in_date | DATE | | ✓ | NULL | |
| stay_duration_months | TINYINT UNSIGNED | | ✓ | NULL | |
| looking_for | ENUM('room_in_flat','flatmate_for_my_flat','either') | | ✗ | 'either' | |
| is_discoverable | BOOLEAN | | ✗ | FALSE | True once profile complete & user opts in |
| profile_completion | TINYINT UNSIGNED | | ✗ | 0 | `CHECK <= 100` |
| deleted_at | DATETIME | | ✓ | NULL | Soft delete |

Indexes: `uq_user_profiles_user (user_id)`, **`idx_user_profiles_discovery_budget (is_discoverable, budget_min, budget_max)`**, `idx_user_profiles_move_in (is_discoverable, move_in_date)`, `idx_user_profiles_gender (gender)`.

### 4.5 `lifestyle_profiles` (1:1 with users)

| Column | Type | Key | Null | Default |
|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | |
| user_id | BIGINT UNSIGNED | FK → users.id (CASCADE), UK | ✗ | |
| sleep_time | TIME | | ✓ | NULL |
| wake_time | TIME | | ✓ | NULL |
| cleaning_frequency | ENUM('daily','every_few_days','weekly','rarely') | | ✓ | NULL |
| smoking | ENUM('never','outside_only','occasionally','regularly') | | ✓ | NULL |
| drinking | ENUM('never','socially','regularly') | | ✓ | NULL |
| diet | ENUM('vegetarian','eggetarian','non_vegetarian','vegan','jain') | | ✓ | NULL |
| cooking_frequency | ENUM('never','sometimes','daily') | | ✓ | NULL |
| pet_status | ENUM('no_pets','has_pets','open_to_pets') | | ✓ | NULL |
| guests_frequency | ENUM('never','rarely','occasionally','often') | | ✓ | NULL |
| parties | ENUM('never','occasionally','often') | | ✓ | NULL |
| work_schedule | ENUM('office_day','hybrid','remote','night_shift','student','irregular') | | ✓ | NULL |
| privacy_level | ENUM('very_private','balanced','very_social') | | ✓ | NULL |
| noise_tolerance | ENUM('low','medium','high') | | ✓ | NULL |
| hobbies | JSON | | ✓ | NULL |

Indexes: `uq_lifestyle_profiles_user`, **`idx_lifestyle_smoking_diet_sleep (smoking, diet, sleep_time)`**, `idx_lifestyle_cleaning (cleaning_frequency)`.
Columns are nullable so onboarding can be completed progressively.

### 4.6 `lifestyle_preferences` (1:N with users)

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | | |
| user_id | BIGINT UNSIGNED | FK → users.id (CASCADE) | ✗ | | |
| preference_key | ENUM(sleep_time, wake_time, cleaning_frequency, smoking, drinking, diet, pets, guests_frequency, parties, work_schedule, privacy_level, noise_tolerance, roommate_gender, roommate_age_range) | | ✗ | | |
| preferred_value | JSON | | ✗ | | Scalar, array or range |
| importance | ENUM('flexible','important','non_negotiable') | | ✗ | 'flexible' | |

Indexes: `uq_lifestyle_preferences_user_key (user_id, preference_key)`, `idx_lifestyle_preferences_key_importance (preference_key, importance)`.

### 4.7 `user_locations`

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | | |
| user_id | BIGINT UNSIGNED | FK → users.id (CASCADE) | ✗ | | |
| city_id | INT UNSIGNED | FK → cities.id | ✗ | | |
| locality_id | INT UNSIGNED | FK → localities.id | ✓ | NULL | NULL = anywhere in city |
| location_type | ENUM('preferred','current','work') | | ✗ | 'preferred' | |
| is_primary | BOOLEAN | | ✗ | FALSE | |
| max_commute_minutes | SMALLINT UNSIGNED | | ✓ | NULL | Used with `work` |

Indexes: `uq_user_locations (user_id, location_type, city_id, locality_id)`, **`idx_user_locations_area (city_id, locality_id, location_type)`**.

### 4.8 `room_listings` *(future: Phase 6)*

| Column | Type | Key | Null | Default | Notes |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | | |
| public_id | CHAR(36) | UK | ✗ | `UUID()` | |
| owner_user_id | BIGINT UNSIGNED | FK → users.id | ✗ | | User or listing manager |
| city_id / locality_id | INT UNSIGNED | FK | ✗ / ✓ | | |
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

Indexes: `uq_room_listings_public_id`, **`idx_room_listings_search (status, city_id, locality_id, monthly_rent)`**, `idx_room_listings_featured (status, is_featured, featured_until)`, `idx_room_listings_available (status, available_from)`, `idx_room_listings_owner (owner_user_id)`.

### 4.9 `listing_images`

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

### 4.10 `user_likes`

| Column | Type | Key | Null | Default |
|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | |
| liker_user_id | BIGINT UNSIGNED | FK → users.id | ✗ | |
| liked_user_id | BIGINT UNSIGNED | FK → users.id | ✗ | |
| action | ENUM('like','pass') | | ✗ | |

Indexes: `uq_user_likes_pair (liker_user_id, liked_user_id)` (idempotent swipes; also excludes already-seen candidates), `idx_user_likes_incoming (liked_user_id, action, created_at)` ("who liked me").
Constraint: `CHECK (liker_user_id <> liked_user_id)`.

### 4.11 `matches`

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

### 4.12 `chat_rooms`

| Column | Type | Key | Null | Default |
|---|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | PK | ✗ | |
| match_id | BIGINT UNSIGNED | FK → matches.id, UK | ✗ | |
| status | ENUM('active','closed') | | ✗ | 'active' |
| last_message_at | DATETIME | | ✓ | NULL |

Indexes: `uq_chat_rooms_match (match_id)`, `idx_chat_rooms_last_message (last_message_at)`. Participants are derived from the match (1:1 chat). Group chats would add a `chat_room_members` table later.

### 4.13 `chat_messages`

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

### 4.14 `verifications`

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

### 4.15 `meeting_schedules`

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

### 4.16 `user_reports`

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

### 4.17 `subscriptions` *(future: Phase 7)*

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

### 4.18 `payments` *(future: Phase 7)*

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
| Government ID number & images | Verification partner (regulated KYC vendor) | Full ID numbers (esp. Aadhaar), document images, OCR output |
| ID verification result | `verifications` (status, provider_reference, masked value, keyed fingerprint) | — |
| Phone / email | `users` (unique, anonymised on deletion) | Shown publicly |
| Exact home address | `room_listings.address_line` (private) | Exposed via public API |
| Payment instruments | Razorpay | Card / UPI / bank details |
| Chat content | `chat_messages` (encrypted at rest by the managed DB) | Used for ads |

Additional rules: least-privilege DB users per environment, TLS for all DB connections, encrypted backups, DPDP-compliant retention (e.g. purge soft-deleted profiles after 90 days, keep moderation evidence for the legally required period).

## 6. Key query patterns & supporting indexes

| Query | Index used |
|---|---|
| Discovery candidates in a locality | `user_locations.idx_user_locations_area` → join `user_profiles` |
| Budget overlap (`a.min <= b.max AND b.min <= a.max`) | `user_profiles.idx_user_profiles_discovery_budget` |
| Non-negotiable smoking/diet filter | `lifestyle_profiles.idx_lifestyle_smoking_diet_sleep` |
| Exclude already-swiped candidates | `user_likes.uq_user_likes_pair` (anti-join) |
| "Who liked me" | `user_likes.idx_user_likes_incoming` |
| My matches | `matches.idx_matches_low_status` ∪ `idx_matches_high_status` |
| Chat history (keyset) | `chat_messages.idx_chat_messages_room_cursor` |
| Listing search by area & rent | `room_listings.idx_room_listings_search` |
| Moderation queues | `user_reports.idx_user_reports_queue`, `verifications.idx_verifications_queue` |

## 7. Intentionally deferred

- `user_blocks` (blocker, blocked) — added with report & block in Phase 3.
- `notifications`, `devices` (push tokens) — Phase 4.
- `audit_logs` for admin actions — Phase 3.
- `refresh_tokens` / sessions — Phase 2 (may live in Redis instead).
- Spatial `POINT` columns + `SPATIAL INDEX` — only if radius search becomes a requirement.

## 8. Running the schema locally

```bash
mysql -u root -p -e "CREATE DATABASE roomiematch CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;"
mysql -u root -p roomiematch < docs/schema.sql
```

Use a throwaway database: Phase 2 migrations will become the source of truth.
