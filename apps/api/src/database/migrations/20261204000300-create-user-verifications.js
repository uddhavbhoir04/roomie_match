"use strict";
const { sql, TIMESTAMPS } = require("./types.js");

/**
 * Optional identity verification submissions.
 * `document_storage_key` points to private storage and is never returned to ordinary users.
 */
exports.migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE user_verifications (
        id                   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        public_id            CHAR(36)        NOT NULL COMMENT 'UUID exposed as verificationId',
        user_id              BIGINT UNSIGNED NOT NULL,
        verification_type    ENUM('IDENTITY') NOT NULL DEFAULT 'IDENTITY',
        status               ENUM('PENDING','APPROVED','REJECTED','RESUBMISSION_REQUIRED') NOT NULL DEFAULT 'PENDING',
        document_storage_key VARCHAR(255)    NOT NULL,
        document_type        ENUM('PASSPORT','DRIVING_LICENCE','VOTER_ID','COLLEGE_OR_WORK_ID') NOT NULL,
        document_mime_type   VARCHAR(100)    NOT NULL,
        document_size_bytes  INT UNSIGNED    NOT NULL,
        submitted_at         DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
        reviewed_at          DATETIME        NULL,
        reviewed_by          BIGINT UNSIGNED NULL,
        rejection_reason     VARCHAR(500)    NULL,
        ${TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_user_verifications_public_id (public_id),
        KEY idx_user_verifications_user_status (user_id, status),
        KEY idx_user_verifications_queue (status, submitted_at),
        CONSTRAINT fk_user_verifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_user_verifications_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS user_verifications");
  },
};
