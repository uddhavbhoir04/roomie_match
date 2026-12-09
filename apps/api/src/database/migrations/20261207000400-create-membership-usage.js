"use strict";
const { sql, TIMESTAMPS } = require("./types.js");

exports.migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE membership_usage (
        id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id      BIGINT UNSIGNED NOT NULL,
        feature_code VARCHAR(64)     NOT NULL,
        usage_count  INT UNSIGNED    NOT NULL DEFAULT 0,
        period_start DATETIME        NOT NULL,
        period_end   DATETIME        NOT NULL,
        ${TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_membership_usage_window (user_id, feature_code, period_start),
        KEY idx_membership_usage_user_feature (user_id, feature_code),
        CONSTRAINT fk_membership_usage_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS membership_usage");
  },
};
