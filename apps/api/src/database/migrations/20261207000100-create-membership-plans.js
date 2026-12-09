"use strict";
const { sql, TIMESTAMPS } = require("./types.js");

exports.migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE membership_plans (
        id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        public_id        CHAR(36)        NOT NULL,
        plan_code        VARCHAR(40)     NOT NULL,
        plan_name        VARCHAR(80)     NOT NULL,
        description      TEXT            NULL,
        billing_interval ENUM('FREE','MONTHLY','QUARTERLY','YEARLY','CUSTOM') NOT NULL DEFAULT 'MONTHLY',
        price_amount     DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
        currency         VARCHAR(3)      NOT NULL DEFAULT 'INR',
        duration_days    INT UNSIGNED    NULL,
        is_active        BOOLEAN         NOT NULL DEFAULT TRUE,
        display_order    INT             NOT NULL DEFAULT 0,
        ${TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_membership_plans_public_id (public_id),
        UNIQUE KEY uq_membership_plans_code (plan_code),
        KEY idx_membership_plans_active_order (is_active, display_order)
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS membership_plans");
  },
};
