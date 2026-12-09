"use strict";
const { sql } = require("./types.js");

/**
 * Adds `super_admin` to `users.role` and moderation status audit columns
 * (`status_reason`, `status_updated_at`, `status_updated_by`).
 */
exports.migration = {
  async up(qi) {
    await sql(
      qi,
      "ALTER TABLE users MODIFY COLUMN role ENUM('user','listing_manager','admin','super_admin') NOT NULL DEFAULT 'user'",
    );
    await sql(
      qi,
      `ALTER TABLE users
        ADD COLUMN status_reason VARCHAR(500) NULL AFTER account_status,
        ADD COLUMN status_updated_at DATETIME NULL,
        ADD COLUMN status_updated_by BIGINT UNSIGNED NULL`,
    );
    await sql(
      qi,
      "ALTER TABLE users ADD CONSTRAINT fk_users_status_updated_by FOREIGN KEY (status_updated_by) REFERENCES users (id) ON DELETE SET NULL",
    );
  },
  async down(qi) {
    await sql(qi, "ALTER TABLE users DROP FOREIGN KEY fk_users_status_updated_by");
    await sql(
      qi,
      "ALTER TABLE users DROP COLUMN status_updated_by, DROP COLUMN status_updated_at, DROP COLUMN status_reason",
    );
    await sql(
      qi,
      "ALTER TABLE users MODIFY COLUMN role ENUM('user','listing_manager','admin') NOT NULL DEFAULT 'user'",
    );
  },
};
