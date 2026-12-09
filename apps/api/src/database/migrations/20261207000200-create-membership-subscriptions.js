"use strict";
const { sql, TIMESTAMPS } = require("./types.js");

exports.migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE membership_subscriptions (
        id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        public_id          CHAR(36)        NOT NULL,
        user_id            BIGINT UNSIGNED NOT NULL,
        plan_id            BIGINT UNSIGNED NOT NULL,
        status             ENUM('PENDING','ACTIVE','EXPIRED','CANCELLED','REVOKED') NOT NULL DEFAULT 'ACTIVE',
        started_at         DATETIME        NOT NULL,
        expires_at         DATETIME        NULL,
        cancelled_at       DATETIME        NULL,
        source             ENUM('SYSTEM','ADMIN','PAYMENT_PROVIDER') NOT NULL DEFAULT 'SYSTEM',
        external_reference VARCHAR(120)    NULL,
        ${TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_membership_subs_public_id (public_id),
        KEY idx_membership_subs_user_status (user_id, status, expires_at),
        KEY idx_membership_subs_expiry (status, expires_at),
        CONSTRAINT fk_membership_subs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_membership_subs_plan FOREIGN KEY (plan_id) REFERENCES membership_plans (id) ON DELETE RESTRICT
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS membership_subscriptions");
  },
};
