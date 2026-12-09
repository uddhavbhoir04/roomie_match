"use strict";
const { sql, TIMESTAMPS } = require("./types.js");

/**
 * Hashed single-use email verification tokens with expiration.
 * Raw tokens are never stored in the database.
 */
exports.migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE email_verification_tokens (
        id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id     BIGINT UNSIGNED NOT NULL,
        token_hash  CHAR(64)        NOT NULL,
        expires_at  DATETIME        NOT NULL,
        used_at     DATETIME        NULL,
        ${TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_email_verification_token_hash (token_hash),
        KEY idx_email_verification_user (user_id, used_at),
        KEY idx_email_verification_expires (expires_at),
        CONSTRAINT fk_email_verification_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS email_verification_tokens");
  },
};
