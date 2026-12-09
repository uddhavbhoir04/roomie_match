"use strict";
const { sql, TIMESTAMPS } = require("./types.js");

exports.migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE property_listing_reports (
        id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        public_id        CHAR(36)        NOT NULL,
        listing_id       BIGINT UNSIGNED NOT NULL,
        reported_by      BIGINT UNSIGNED NOT NULL,
        reason           ENUM('FAKE_LISTING','INCORRECT_PRICE','SCAM','INAPPROPRIATE_CONTENT','DUPLICATE_LISTING','OTHER') NOT NULL,
        description      TEXT            NOT NULL,
        status           ENUM('OPEN','UNDER_REVIEW','RESOLVED','DISMISSED') NOT NULL DEFAULT 'OPEN',
        reviewed_by      BIGINT UNSIGNED NULL,
        reviewed_at      DATETIME        NULL,
        resolution_notes TEXT            NULL,
        ${TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_plr_public_id (public_id),
        UNIQUE KEY uq_plr_listing_reporter (listing_id, reported_by),
        KEY idx_plr_status (status, created_at),
        CONSTRAINT fk_plr_listing FOREIGN KEY (listing_id) REFERENCES property_listings (id) ON DELETE CASCADE,
        CONSTRAINT fk_plr_reporter FOREIGN KEY (reported_by) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_plr_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS property_listing_reports");
  },
};
