"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.migration = void 0;
const types_js_1 = require("./types.js");
/**
 * User safety reports. Reporter identity is never exposed to the reported user.
 */
exports.migration = {
    async up(qi) {
        await (0, types_js_1.sql)(qi, `CREATE TABLE user_reports (
        id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        public_id         CHAR(36)        NOT NULL COMMENT 'UUID exposed by the API as reportId',
        reporter_user_id  BIGINT UNSIGNED NOT NULL,
        reported_user_id  BIGINT UNSIGNED NOT NULL,
        reason            ENUM('INAPPROPRIATE_BEHAVIOUR','HARASSMENT','SPAM','FAKE_PROFILE','SCAM','OTHER') NOT NULL,
        description       TEXT            NOT NULL,
        status            ENUM('open','under_review','action_taken','dismissed') NOT NULL DEFAULT 'open',
        ${types_js_1.TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_user_reports_public_id (public_id),
        KEY idx_user_reports_status (status, created_at),
        KEY idx_user_reports_reported (reported_user_id),
        KEY idx_user_reports_reporter (reporter_user_id),
        CONSTRAINT fk_user_reports_reporter FOREIGN KEY (reporter_user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_user_reports_reported FOREIGN KEY (reported_user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT chk_user_reports_not_self CHECK (reporter_user_id <> reported_user_id)
      ) /*TABLE_OPTIONS*/`);
    },
    async down(qi) {
        await (0, types_js_1.sql)(qi, "DROP TABLE IF EXISTS user_reports");
    },
};
