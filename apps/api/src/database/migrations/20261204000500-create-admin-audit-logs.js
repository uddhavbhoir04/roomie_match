"use strict";
const { sql } = require("./types.js");

/**
 * Immutable audit trail for administrative moderation and verification actions.
 */
exports.migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE admin_audit_logs (
        id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        public_id         CHAR(36)        NOT NULL,
        actor_user_id     BIGINT UNSIGNED NOT NULL,
        action            VARCHAR(80)     NOT NULL,
        target_type       VARCHAR(40)     NOT NULL,
        target_public_id  CHAR(36)        NOT NULL,
        details           JSON            NULL,
        created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_admin_audit_logs_public_id (public_id),
        KEY idx_admin_audit_actor (actor_user_id, created_at),
        KEY idx_admin_audit_target (target_type, target_public_id),
        CONSTRAINT fk_admin_audit_actor FOREIGN KEY (actor_user_id) REFERENCES users (id) ON DELETE CASCADE
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS admin_audit_logs");
  },
};
