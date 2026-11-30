-- =============================================================================
-- RoomieMatch — reference schema (MySQL 8.0.16+)
-- Source of truth for docs/DATABASE_DESIGN.md. Phase 2 will turn this into
-- versioned Sequelize migrations; do not hand-edit production from this file.
--
-- Conventions
--   * BIGINT UNSIGNED surrogate keys for high-volume tables, INT UNSIGNED for
--     small reference tables.
--   * public_id (UUID) is what the API exposes — never raw auto-increment IDs.
--   * All timestamps stored in UTC.
--   * Soft delete (deleted_at) only on: users, user_profiles, room_listings,
--     chat_messages.
--   * Money stored as integer paise (payments) or whole rupees (rents/budgets).
-- =============================================================================

SET NAMES utf8mb4;

-- -----------------------------------------------------------------------------
-- Reference: cities & localities (multi-city expansion)
-- -----------------------------------------------------------------------------
CREATE TABLE cities (
  id            INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  name          VARCHAR(80)      NOT NULL,
  state         VARCHAR(80)      NOT NULL,
  slug          VARCHAR(80)      NOT NULL,
  is_active     BOOLEAN          NOT NULL DEFAULT FALSE,
  created_at    DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cities_slug (slug),
  KEY idx_cities_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE localities (
  id            INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  city_id       INT UNSIGNED     NOT NULL,
  name          VARCHAR(100)     NOT NULL,
  slug          VARCHAR(100)     NOT NULL,
  latitude      DECIMAL(9,6)     NULL,
  longitude     DECIMAL(9,6)     NULL,
  is_active     BOOLEAN          NOT NULL DEFAULT TRUE,
  created_at    DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_localities_city_slug (city_id, slug),
  CONSTRAINT fk_localities_city FOREIGN KEY (city_id) REFERENCES cities (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- Identity
-- -----------------------------------------------------------------------------
CREATE TABLE users (
  id                 BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  public_id          CHAR(36)         NOT NULL DEFAULT (UUID()),
  phone_e164         VARCHAR(16)      NULL,
  email              VARCHAR(255)     NULL,
  password_hash      VARCHAR(255)     NULL,
  role               ENUM('user','listing_manager','admin') NOT NULL DEFAULT 'user',
  status             ENUM('pending','active','suspended','deactivated') NOT NULL DEFAULT 'pending',
  phone_verified_at  DATETIME         NULL,
  email_verified_at  DATETIME         NULL,
  last_active_at     DATETIME         NULL,
  created_at         DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at         DATETIME         NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_public_id (public_id),
  UNIQUE KEY uq_users_phone (phone_e164),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role_status (role, status),
  KEY idx_users_last_active (last_active_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE user_profiles (
  id                    BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  user_id               BIGINT UNSIGNED  NOT NULL,
  first_name            VARCHAR(60)      NOT NULL,
  last_name             VARCHAR(60)      NULL,
  date_of_birth         DATE             NULL,
  gender                ENUM('female','male','non_binary','prefer_not_to_say') NULL,
  occupation_type       ENUM('working_professional','student','self_employed','other') NULL,
  occupation_title      VARCHAR(100)     NULL,
  company_or_college    VARCHAR(120)     NULL,
  bio                   VARCHAR(500)     NULL,
  avatar_url            VARCHAR(500)     NULL,
  budget_min            INT UNSIGNED     NULL COMMENT 'INR per month',
  budget_max            INT UNSIGNED     NULL COMMENT 'INR per month',
  move_in_date          DATE             NULL,
  stay_duration_months  TINYINT UNSIGNED NULL,
  looking_for           ENUM('room_in_flat','flatmate_for_my_flat','either') NOT NULL DEFAULT 'either',
  is_discoverable       BOOLEAN          NOT NULL DEFAULT FALSE,
  profile_completion    TINYINT UNSIGNED NOT NULL DEFAULT 0,
  created_at            DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at            DATETIME         NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_profiles_user (user_id),
  KEY idx_user_profiles_discovery_budget (is_discoverable, budget_min, budget_max),
  KEY idx_user_profiles_move_in (is_discoverable, move_in_date),
  KEY idx_user_profiles_gender (gender),
  CONSTRAINT fk_user_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT chk_user_profiles_budget CHECK (budget_min IS NULL OR budget_max IS NULL OR budget_min <= budget_max),
  CONSTRAINT chk_user_profiles_completion CHECK (profile_completion <= 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- Lifestyle: what I am (profiles) vs what I want (preferences)
-- -----------------------------------------------------------------------------
CREATE TABLE lifestyle_profiles (
  id                  BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  user_id             BIGINT UNSIGNED  NOT NULL,
  sleep_time          TIME             NULL,
  wake_time           TIME             NULL,
  cleaning_frequency  ENUM('daily','every_few_days','weekly','rarely') NULL,
  smoking             ENUM('never','outside_only','occasionally','regularly') NULL,
  drinking            ENUM('never','socially','regularly') NULL,
  diet                ENUM('vegetarian','eggetarian','non_vegetarian','vegan','jain') NULL,
  cooking_frequency   ENUM('never','sometimes','daily') NULL,
  pet_status          ENUM('no_pets','has_pets','open_to_pets') NULL,
  guests_frequency    ENUM('never','rarely','occasionally','often') NULL,
  parties             ENUM('never','occasionally','often') NULL,
  work_schedule       ENUM('office_day','hybrid','remote','night_shift','student','irregular') NULL,
  privacy_level       ENUM('very_private','balanced','very_social') NULL,
  noise_tolerance     ENUM('low','medium','high') NULL,
  hobbies             JSON             NULL COMMENT 'array of hobby slugs',
  created_at          DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_lifestyle_profiles_user (user_id),
  KEY idx_lifestyle_smoking_diet_sleep (smoking, diet, sleep_time),
  KEY idx_lifestyle_cleaning (cleaning_frequency),
  CONSTRAINT fk_lifestyle_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE lifestyle_preferences (
  id               BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  user_id          BIGINT UNSIGNED  NOT NULL,
  preference_key   ENUM(
                     'sleep_time','wake_time','cleaning_frequency','smoking','drinking',
                     'diet','pets','guests_frequency','parties','work_schedule',
                     'privacy_level','noise_tolerance','roommate_gender','roommate_age_range'
                   ) NOT NULL,
  preferred_value  JSON             NOT NULL COMMENT 'e.g. "23:00", ["vegetarian","vegan"], {"min":22,"max":30}',
  importance       ENUM('flexible','important','non_negotiable') NOT NULL DEFAULT 'flexible',
  created_at       DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_lifestyle_preferences_user_key (user_id, preference_key),
  KEY idx_lifestyle_preferences_key_importance (preference_key, importance),
  CONSTRAINT fk_lifestyle_preferences_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE user_locations (
  id                   BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  user_id              BIGINT UNSIGNED  NOT NULL,
  city_id              INT UNSIGNED     NOT NULL,
  locality_id          INT UNSIGNED     NULL,
  location_type        ENUM('preferred','current','work') NOT NULL DEFAULT 'preferred',
  is_primary           BOOLEAN          NOT NULL DEFAULT FALSE,
  max_commute_minutes  SMALLINT UNSIGNED NULL,
  created_at           DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_locations (user_id, location_type, city_id, locality_id),
  KEY idx_user_locations_area (city_id, locality_id, location_type),
  CONSTRAINT fk_user_locations_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_user_locations_city FOREIGN KEY (city_id) REFERENCES cities (id),
  CONSTRAINT fk_user_locations_locality FOREIGN KEY (locality_id) REFERENCES localities (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- Listings (future phase)
-- -----------------------------------------------------------------------------
CREATE TABLE room_listings (
  id                       BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  public_id                CHAR(36)         NOT NULL DEFAULT (UUID()),
  owner_user_id            BIGINT UNSIGNED  NOT NULL,
  city_id                  INT UNSIGNED     NOT NULL,
  locality_id              INT UNSIGNED     NULL,
  title                    VARCHAR(150)     NOT NULL,
  description              TEXT             NULL,
  listing_type             ENUM('room_in_shared_flat','entire_flat') NOT NULL,
  bhk                      TINYINT UNSIGNED NOT NULL,
  rooms_available          TINYINT UNSIGNED NOT NULL DEFAULT 1,
  monthly_rent             INT UNSIGNED     NOT NULL COMMENT 'INR',
  security_deposit         INT UNSIGNED     NULL COMMENT 'INR',
  maintenance_monthly      INT UNSIGNED     NULL COMMENT 'INR',
  furnishing               ENUM('unfurnished','semi_furnished','fully_furnished') NOT NULL DEFAULT 'semi_furnished',
  available_from           DATE             NOT NULL,
  preferred_tenant_gender  ENUM('female','male','any') NOT NULL DEFAULT 'any',
  address_line             VARCHAR(255)     NULL COMMENT 'private — never returned publicly',
  latitude                 DECIMAL(9,6)     NULL,
  longitude                DECIMAL(9,6)     NULL,
  amenities                JSON             NULL,
  status                   ENUM('draft','pending_review','active','paused','rented','rejected') NOT NULL DEFAULT 'draft',
  is_verified              BOOLEAN          NOT NULL DEFAULT FALSE,
  verified_at              DATETIME         NULL,
  is_featured              BOOLEAN          NOT NULL DEFAULT FALSE,
  featured_until           DATETIME         NULL,
  created_at               DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at               DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at               DATETIME         NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_room_listings_public_id (public_id),
  KEY idx_room_listings_search (status, city_id, locality_id, monthly_rent),
  KEY idx_room_listings_featured (status, is_featured, featured_until),
  KEY idx_room_listings_available (status, available_from),
  KEY idx_room_listings_owner (owner_user_id),
  CONSTRAINT fk_room_listings_owner FOREIGN KEY (owner_user_id) REFERENCES users (id),
  CONSTRAINT fk_room_listings_city FOREIGN KEY (city_id) REFERENCES cities (id),
  CONSTRAINT fk_room_listings_locality FOREIGN KEY (locality_id) REFERENCES localities (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE listing_images (
  id           BIGINT UNSIGNED   NOT NULL AUTO_INCREMENT,
  listing_id   BIGINT UNSIGNED   NOT NULL,
  storage_key  VARCHAR(255)      NOT NULL COMMENT 'S3 / Cloudinary object key',
  url          VARCHAR(500)      NOT NULL,
  width        SMALLINT UNSIGNED NULL,
  height       SMALLINT UNSIGNED NULL,
  sort_order   TINYINT UNSIGNED  NOT NULL DEFAULT 0,
  is_cover     BOOLEAN           NOT NULL DEFAULT FALSE,
  created_at   DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_listing_images_key (storage_key),
  KEY idx_listing_images_order (listing_id, sort_order),
  CONSTRAINT fk_listing_images_listing FOREIGN KEY (listing_id) REFERENCES room_listings (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- Discovery: likes & matches
-- -----------------------------------------------------------------------------
CREATE TABLE user_likes (
  id             BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  liker_user_id  BIGINT UNSIGNED  NOT NULL,
  liked_user_id  BIGINT UNSIGNED  NOT NULL,
  action         ENUM('like','pass') NOT NULL,
  created_at     DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_likes_pair (liker_user_id, liked_user_id),
  KEY idx_user_likes_incoming (liked_user_id, action, created_at),
  CONSTRAINT fk_user_likes_liker FOREIGN KEY (liker_user_id) REFERENCES users (id),
  CONSTRAINT fk_user_likes_liked FOREIGN KEY (liked_user_id) REFERENCES users (id),
  CONSTRAINT chk_user_likes_not_self CHECK (liker_user_id <> liked_user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE matches (
  id                    BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  user_low_id           BIGINT UNSIGNED  NOT NULL COMMENT 'smaller user id of the pair',
  user_high_id          BIGINT UNSIGNED  NOT NULL COMMENT 'larger user id of the pair',
  status                ENUM('active','unmatched','blocked') NOT NULL DEFAULT 'active',
  compatibility_score   TINYINT UNSIGNED NULL COMMENT 'snapshot at match time, 0-100',
  matched_at            DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at              DATETIME         NULL,
  ended_by_user_id      BIGINT UNSIGNED  NULL,
  created_at            DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_matches_pair (user_low_id, user_high_id),
  KEY idx_matches_high_status (user_high_id, status),
  KEY idx_matches_low_status (user_low_id, status),
  CONSTRAINT fk_matches_low FOREIGN KEY (user_low_id) REFERENCES users (id),
  CONSTRAINT fk_matches_high FOREIGN KEY (user_high_id) REFERENCES users (id),
  CONSTRAINT fk_matches_ended_by FOREIGN KEY (ended_by_user_id) REFERENCES users (id),
  CONSTRAINT chk_matches_order CHECK (user_low_id < user_high_id),
  CONSTRAINT chk_matches_score CHECK (compatibility_score IS NULL OR compatibility_score <= 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- Chat
-- -----------------------------------------------------------------------------
CREATE TABLE chat_rooms (
  id               BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  match_id         BIGINT UNSIGNED  NOT NULL,
  status           ENUM('active','closed') NOT NULL DEFAULT 'active',
  last_message_at  DATETIME         NULL,
  created_at       DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_chat_rooms_match (match_id),
  KEY idx_chat_rooms_last_message (last_message_at),
  CONSTRAINT fk_chat_rooms_match FOREIGN KEY (match_id) REFERENCES matches (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE chat_messages (
  id                 BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  chat_room_id       BIGINT UNSIGNED  NOT NULL,
  sender_user_id     BIGINT UNSIGNED  NOT NULL,
  message_type       ENUM('text','image','system','meeting_proposal') NOT NULL DEFAULT 'text',
  body               TEXT             NULL,
  attachment_url     VARCHAR(500)     NULL,
  client_message_id  CHAR(36)         NULL COMMENT 'idempotency key from the client',
  read_at            DATETIME         NULL,
  created_at         DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at         DATETIME         NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_chat_messages_client (sender_user_id, client_message_id),
  KEY idx_chat_messages_room_cursor (chat_room_id, id),
  CONSTRAINT fk_chat_messages_room FOREIGN KEY (chat_room_id) REFERENCES chat_rooms (id) ON DELETE CASCADE,
  CONSTRAINT fk_chat_messages_sender FOREIGN KEY (sender_user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- Trust & safety
-- -----------------------------------------------------------------------------
CREATE TABLE verifications (
  id                   BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  user_id              BIGINT UNSIGNED  NOT NULL,
  verification_type    ENUM('phone','email','government_id','selfie_liveness','employment','property_ownership') NOT NULL,
  status               ENUM('pending','in_review','verified','rejected','expired') NOT NULL DEFAULT 'pending',
  provider             VARCHAR(50)      NULL COMMENT 'verification vendor; documents live there, not here',
  provider_reference   VARCHAR(120)     NULL,
  document_type        ENUM('aadhaar','pan','passport','driving_licence','voter_id') NULL,
  document_masked      VARCHAR(20)      NULL COMMENT 'e.g. XXXX-XXXX-1234; never the full number',
  document_fingerprint CHAR(64)         NULL COMMENT 'HMAC-SHA256 for duplicate detection',
  listing_id           BIGINT UNSIGNED  NULL COMMENT 'for property_ownership checks',
  rejection_reason     VARCHAR(255)     NULL,
  reviewed_by_user_id  BIGINT UNSIGNED  NULL,
  verified_at          DATETIME         NULL,
  expires_at           DATETIME         NULL,
  created_at           DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_verifications_provider_ref (provider, provider_reference),
  KEY idx_verifications_user_type (user_id, verification_type, status),
  KEY idx_verifications_queue (status, created_at),
  KEY idx_verifications_fingerprint (document_fingerprint),
  CONSTRAINT fk_verifications_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_verifications_listing FOREIGN KEY (listing_id) REFERENCES room_listings (id),
  CONSTRAINT fk_verifications_reviewer FOREIGN KEY (reviewed_by_user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE meeting_schedules (
  id                    BIGINT UNSIGNED   NOT NULL AUTO_INCREMENT,
  match_id              BIGINT UNSIGNED   NOT NULL,
  proposed_by_user_id   BIGINT UNSIGNED   NOT NULL,
  meeting_type          ENUM('video_call','in_person_public','property_visit') NOT NULL,
  listing_id            BIGINT UNSIGNED   NULL,
  scheduled_at          DATETIME          NOT NULL,
  duration_minutes      SMALLINT UNSIGNED NOT NULL DEFAULT 30,
  location_name         VARCHAR(150)      NULL,
  location_notes        VARCHAR(255)      NULL,
  status                ENUM('proposed','accepted','declined','cancelled','completed') NOT NULL DEFAULT 'proposed',
  responded_at          DATETIME          NULL,
  cancelled_by_user_id  BIGINT UNSIGNED   NULL,
  proposer_decision     ENUM('yes','no','undecided') NULL COMMENT 'live together? (journey step 14)',
  invitee_decision      ENUM('yes','no','undecided') NULL,
  created_at            DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_meetings_match_time (match_id, scheduled_at),
  KEY idx_meetings_status_time (status, scheduled_at),
  CONSTRAINT fk_meetings_match FOREIGN KEY (match_id) REFERENCES matches (id),
  CONSTRAINT fk_meetings_proposer FOREIGN KEY (proposed_by_user_id) REFERENCES users (id),
  CONSTRAINT fk_meetings_listing FOREIGN KEY (listing_id) REFERENCES room_listings (id),
  CONSTRAINT fk_meetings_cancelled_by FOREIGN KEY (cancelled_by_user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE user_reports (
  id                   BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  reporter_user_id     BIGINT UNSIGNED  NOT NULL,
  reported_user_id     BIGINT UNSIGNED  NULL,
  reported_listing_id  BIGINT UNSIGNED  NULL,
  reported_message_id  BIGINT UNSIGNED  NULL,
  reason               ENUM('fake_profile','harassment','inappropriate_content','scam_or_fraud','safety_concern','spam','other') NOT NULL,
  details              TEXT             NULL,
  status               ENUM('open','under_review','action_taken','dismissed') NOT NULL DEFAULT 'open',
  reviewed_by_user_id  BIGINT UNSIGNED  NULL,
  resolution_notes     TEXT             NULL,
  resolved_at          DATETIME         NULL,
  created_at           DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_user_reports_queue (status, created_at),
  KEY idx_user_reports_reported_user (reported_user_id),
  KEY idx_user_reports_reporter (reporter_user_id),
  CONSTRAINT fk_user_reports_reporter FOREIGN KEY (reporter_user_id) REFERENCES users (id),
  CONSTRAINT fk_user_reports_user FOREIGN KEY (reported_user_id) REFERENCES users (id),
  CONSTRAINT fk_user_reports_listing FOREIGN KEY (reported_listing_id) REFERENCES room_listings (id),
  CONSTRAINT fk_user_reports_message FOREIGN KEY (reported_message_id) REFERENCES chat_messages (id),
  CONSTRAINT fk_user_reports_reviewer FOREIGN KEY (reviewed_by_user_id) REFERENCES users (id),
  CONSTRAINT chk_user_reports_target CHECK (
    reported_user_id IS NOT NULL OR reported_listing_id IS NOT NULL OR reported_message_id IS NOT NULL
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- Monetisation (future phase — Razorpay)
-- -----------------------------------------------------------------------------
CREATE TABLE subscriptions (
  id                        BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  user_id                   BIGINT UNSIGNED  NOT NULL,
  plan_code                 VARCHAR(40)      NOT NULL COMMENT 'e.g. premium_monthly; plans defined in config',
  status                    ENUM('created','active','past_due','cancelled','expired') NOT NULL DEFAULT 'created',
  provider                  ENUM('razorpay') NOT NULL DEFAULT 'razorpay',
  provider_subscription_id  VARCHAR(64)      NULL,
  current_period_start      DATETIME         NULL,
  current_period_end        DATETIME         NULL,
  cancel_at_period_end      BOOLEAN          NOT NULL DEFAULT FALSE,
  cancelled_at              DATETIME         NULL,
  created_at                DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at                DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_subscriptions_provider_id (provider, provider_subscription_id),
  KEY idx_subscriptions_user_status (user_id, status),
  KEY idx_subscriptions_renewal (status, current_period_end),
  CONSTRAINT fk_subscriptions_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE payments (
  id                      BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  user_id                 BIGINT UNSIGNED  NOT NULL,
  subscription_id         BIGINT UNSIGNED  NULL,
  listing_id              BIGINT UNSIGNED  NULL,
  purpose                 ENUM('subscription','featured_listing','verified_listing','assisted_matching') NOT NULL,
  amount_paise            INT UNSIGNED     NOT NULL,
  currency                CHAR(3)          NOT NULL DEFAULT 'INR',
  status                  ENUM('created','authorized','captured','failed','refunded','partially_refunded') NOT NULL DEFAULT 'created',
  provider                ENUM('razorpay') NOT NULL DEFAULT 'razorpay',
  provider_order_id       VARCHAR(64)      NOT NULL,
  provider_payment_id     VARCHAR(64)      NULL,
  refunded_amount_paise   INT UNSIGNED     NOT NULL DEFAULT 0,
  failure_reason          VARCHAR(255)     NULL,
  paid_at                 DATETIME         NULL,
  metadata                JSON             NULL,
  created_at              DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at              DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payments_order (provider, provider_order_id),
  UNIQUE KEY uq_payments_payment (provider, provider_payment_id),
  KEY idx_payments_user_created (user_id, created_at),
  KEY idx_payments_status (status, created_at),
  CONSTRAINT fk_payments_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_payments_subscription FOREIGN KEY (subscription_id) REFERENCES subscriptions (id),
  CONSTRAINT fk_payments_listing FOREIGN KEY (listing_id) REFERENCES room_listings (id),
  CONSTRAINT chk_payments_refund CHECK (refunded_amount_paise <= amount_paise)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- Seed: launch city & neighbourhoods
-- -----------------------------------------------------------------------------
INSERT INTO cities (name, state, slug, is_active) VALUES ('Mumbai', 'Maharashtra', 'mumbai', TRUE);

INSERT INTO localities (city_id, name, slug)
SELECT id, l.name, l.slug FROM cities
CROSS JOIN (
  SELECT 'Andheri' AS name, 'andheri' AS slug UNION ALL
  SELECT 'Powai', 'powai' UNION ALL
  SELECT 'Bandra', 'bandra' UNION ALL
  SELECT 'Thane', 'thane' UNION ALL
  SELECT 'Navi Mumbai', 'navi-mumbai'
) AS l
WHERE cities.slug = 'mumbai';
