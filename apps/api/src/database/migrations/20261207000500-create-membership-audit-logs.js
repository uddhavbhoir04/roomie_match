"use strict";
const { sql } = require("./types.js");

exports.migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE membership_audit_logs (
        id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id       BIGINT UNSIGNED NOT NULL,
        admin_user_id BIGINT UNSIGNED NULL,
        action        VARCHAR(64)     NOT NULL,
        old_value     JSON            NULL,
        new_value     JSON            NULL,
        reason        VARCHAR(500)    NULL,
        created_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_membership_audit_user (user_id, created_at),
        KEY idx_membership_audit_admin (admin_user_id, created_at),
        CONSTRAINT fk_membership_audit_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_membership_audit_admin FOREIGN KEY (admin_user_id) REFERENCES users (id) ON DELETE SET NULL
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS membership_audit_logs");
  },
};
