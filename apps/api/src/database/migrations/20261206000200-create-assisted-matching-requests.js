"use strict";
const { sql, TIMESTAMPS } = require("./types.js");

exports.migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE assisted_matching_requests (
        id                      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        public_id               CHAR(36)        NOT NULL,
        requester_id            BIGINT UNSIGNED NOT NULL,
        suggested_user_id       BIGINT UNSIGNED NULL,
        assigned_admin_id       BIGINT UNSIGNED NULL,
        preferred_city          VARCHAR(40)     NULL,
        preferred_localities    JSON            NULL,
        budget_min              INT UNSIGNED    NULL,
        budget_max              INT UNSIGNED    NULL,
        move_in_date            DATE            NULL,
        notes                   TEXT            NULL,
        admin_notes             TEXT            NULL,
        status                  ENUM('REQUESTED','UNDER_REVIEW','SUGGESTED','ACCEPTED','DECLINED','CLOSED') NOT NULL DEFAULT 'REQUESTED',
        requester_decision      ENUM('PENDING','ACCEPTED','DECLINED') NOT NULL DEFAULT 'PENDING',
        suggested_user_decision ENUM('PENDING','ACCEPTED','DECLINED') NOT NULL DEFAULT 'PENDING',
        reviewed_at             DATETIME        NULL,
        ${TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_assisted_matching_public_id (public_id),
        KEY idx_assisted_matching_requester (requester_id, status),
        KEY idx_assisted_matching_suggested (suggested_user_id, status),
        KEY idx_assisted_matching_status_city (status, preferred_city),
        CONSTRAINT fk_assisted_requester FOREIGN KEY (requester_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_assisted_suggested FOREIGN KEY (suggested_user_id) REFERENCES users (id) ON DELETE SET NULL,
        CONSTRAINT fk_assisted_admin FOREIGN KEY (assigned_admin_id) REFERENCES users (id) ON DELETE SET NULL
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS assisted_matching_requests");
  },
};
