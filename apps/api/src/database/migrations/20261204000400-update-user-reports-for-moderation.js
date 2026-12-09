"use strict";
const { sql } = require("./types.js");

/**
 * Adds `resolved` status and moderation metadata (`reviewed_by_user_id`, `moderation_action`,
 * `resolution_notes`, `resolved_at`) to `user_reports`.
 */
exports.migration = {
  async up(qi) {
    await sql(
      qi,
      "ALTER TABLE user_reports MODIFY COLUMN status ENUM('open','under_review','resolved','dismissed','action_taken') NOT NULL DEFAULT 'open'",
    );
    await sql(
      qi,
      `ALTER TABLE user_reports
        ADD COLUMN reviewed_by_user_id BIGINT UNSIGNED NULL AFTER status,
        ADD COLUMN moderation_action VARCHAR(100) NULL,
        ADD COLUMN resolution_notes TEXT NULL,
        ADD COLUMN resolved_at DATETIME NULL`,
    );
    await sql(
      qi,
      "ALTER TABLE user_reports ADD CONSTRAINT fk_user_reports_reviewer FOREIGN KEY (reviewed_by_user_id) REFERENCES users (id) ON DELETE SET NULL",
    );
  },
  async down(qi) {
    await sql(qi, "ALTER TABLE user_reports DROP FOREIGN KEY fk_user_reports_reviewer");
    await sql(
      qi,
      "ALTER TABLE user_reports DROP COLUMN resolved_at, DROP COLUMN resolution_notes, DROP COLUMN moderation_action, DROP COLUMN reviewed_by_user_id",
    );
    await sql(
      qi,
      "ALTER TABLE user_reports MODIFY COLUMN status ENUM('open','under_review','action_taken','dismissed') NOT NULL DEFAULT 'open'",
    );
  },
};
