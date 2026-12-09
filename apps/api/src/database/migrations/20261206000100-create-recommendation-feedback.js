"use strict";
const { sql, TIMESTAMPS } = require("./types.js");

exports.migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE recommendation_feedback (
        id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id         BIGINT UNSIGNED NOT NULL,
        target_user_id  BIGINT UNSIGNED NOT NULL,
        feedback        ENUM('RELEVANT','NOT_RELEVANT','INTERESTED','NOT_INTERESTED') NOT NULL,
        reason          VARCHAR(100)    NULL,
        ${TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_recommendation_feedback_pair (user_id, target_user_id),
        KEY idx_recommendation_feedback_target (target_user_id),
        CONSTRAINT fk_rec_feedback_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_rec_feedback_target FOREIGN KEY (target_user_id) REFERENCES users (id) ON DELETE CASCADE
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS recommendation_feedback");
  },
};
