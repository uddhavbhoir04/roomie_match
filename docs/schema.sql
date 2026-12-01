-- =============================================================================
-- RoomieMatch — FUTURE-PHASE reference schema (MySQL 8.0.17+)
--
-- Phase 2 tables (users, user_profiles, user_locations, lifestyle_profiles,
-- lifestyle_preferences, refresh_tokens) are created by the versioned migrations
-- in apps/api/src/database/migrations — those are the source of truth.
--
-- This file holds the DESIGN for tables planned in Phases 3–7. It is loaded on
-- top of a migrated database to validate the design; each table will become a
-- migration when its phase starts. Do not run this against production.
--
-- Conventions
--   * BIGINT UNSIGNED surrogate keys; public_id (UUID) is what the API exposes.
--   * All timestamps stored in UTC.
--   * Soft delete (deleted_at) on: users, room_listings, chat_messages.
--   * Money: whole rupees for rents/budgets, integer paise for payments.
--   * Locations are city/locality slugs validated against src/config/locations.ts.
-- =============================================================================

SET NAMES utf8mb4;

-- -----------------------------------------------------------------------------
-- Listings (future phase)
-- -----------------------------------------------------------------------------
CREATE TABLE room_listings (
  id                       BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  public_id                CHAR(36)         NOT NULL DEFAULT (UUID()),
  owner_user_id            BIGINT UNSIGNED  NOT NULL,
  city                     VARCHAR(40)      NOT NULL COMMENT 'city slug (src/config/locations.ts)',
  locality                 VARCHAR(40)      NULL     COMMENT 'locality slug',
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
  KEY idx_room_listings_search (status, city, locality, monthly_rent),
  KEY idx_room_listings_featured (status, is_featured, featured_until),
  KEY idx_room_listings_available (status, available_from),
  KEY idx_room_listings_owner (owner_user_id),
  CONSTRAINT fk_room_listings_owner FOREIGN KEY (owner_user_id) REFERENCES users (id)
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
