"use strict";
const { sql, TIMESTAMPS } = require("./types.js");

/**
 * Listing enquiries connect an interested seeker with an approved, available listing owner
 * without weakening Phase 4's mutual-match requirement on `conversations`.
 */
exports.migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE listing_enquiries (
        id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        public_id             CHAR(36)        NOT NULL,
        listing_id            BIGINT UNSIGNED NOT NULL,
        enquirer_user_id      BIGINT UNSIGNED NOT NULL,
        owner_user_id         BIGINT UNSIGNED NOT NULL,
        message               TEXT            NOT NULL,
        match_conversation_id BIGINT UNSIGNED NULL,
        status                ENUM('OPEN','CLOSED') NOT NULL DEFAULT 'OPEN',
        ${TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_listing_enquiries_public_id (public_id),
        UNIQUE KEY uq_listing_enquiries_pair (listing_id, enquirer_user_id),
        KEY idx_listing_enquiries_owner (owner_user_id, created_at),
        CONSTRAINT fk_le_listing FOREIGN KEY (listing_id) REFERENCES property_listings (id) ON DELETE CASCADE,
        CONSTRAINT fk_le_enquirer FOREIGN KEY (enquirer_user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_le_owner FOREIGN KEY (owner_user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_le_match_conv FOREIGN KEY (match_conversation_id) REFERENCES conversations (id) ON DELETE SET NULL
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS listing_enquiries");
  },
};
