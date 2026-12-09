"use strict";
const { sql, TIMESTAMPS } = require("./types.js");

exports.migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE plan_entitlements (
        id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        plan_id       BIGINT UNSIGNED NOT NULL,
        feature_code  VARCHAR(64)     NOT NULL,
        is_enabled    BOOLEAN         NOT NULL DEFAULT FALSE,
        limit_value   INT UNSIGNED    NULL,
        limit_period  ENUM('DAILY','WEEKLY','MONTHLY','LIFETIME','NONE') NOT NULL DEFAULT 'NONE',
        configuration JSON            NULL,
        ${TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_plan_entitlements_plan_feature (plan_id, feature_code),
        KEY idx_plan_entitlements_feature (feature_code),
        CONSTRAINT fk_plan_entitlements_plan FOREIGN KEY (plan_id) REFERENCES membership_plans (id) ON DELETE CASCADE
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS plan_entitlements");
  },
};
