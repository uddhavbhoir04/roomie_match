"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.migration = void 0;
const types_js_1 = require("./types.js");
/**
 * A mutual match. The pair is stored in canonical order (user_one_id < user_two_id),
 * so the unique key makes a duplicate match for the same pair impossible.
 * Matches are never deleted: unmatching/blocking changes `status` (future chat rows reference them).
 */
exports.migration = {
    async up(qi) {
        await (0, types_js_1.sql)(qi, `CREATE TABLE matches (
        id                            BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
        public_id                     CHAR(36)         NOT NULL COMMENT 'UUID exposed by the API as matchId',
        user_one_id                   BIGINT UNSIGNED  NOT NULL COMMENT 'smaller user id of the pair',
        user_two_id                   BIGINT UNSIGNED  NOT NULL COMMENT 'larger user id of the pair',
        compatibility_score_at_match  TINYINT UNSIGNED NOT NULL COMMENT 'server-computed snapshot, 0-100',
        status                        ENUM('active','unmatched','blocked') NOT NULL DEFAULT 'active',
        matched_at                    DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
        ended_at                      DATETIME         NULL,
        ended_by_user_id              BIGINT UNSIGNED  NULL,
        ${types_js_1.TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_matches_public_id (public_id),
        UNIQUE KEY uq_matches_pair (user_one_id, user_two_id),
        KEY idx_matches_one_status (user_one_id, status),
        KEY idx_matches_two_status (user_two_id, status),
        CONSTRAINT fk_matches_one FOREIGN KEY (user_one_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_matches_two FOREIGN KEY (user_two_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_matches_ended_by FOREIGN KEY (ended_by_user_id) REFERENCES users (id) ON DELETE SET NULL,
        CONSTRAINT chk_matches_order CHECK (user_one_id < user_two_id),
        CONSTRAINT chk_matches_score CHECK (compatibility_score_at_match <= 100)
      ) /*TABLE_OPTIONS*/`);
    },
    async down(qi) {
        await (0, types_js_1.sql)(qi, "DROP TABLE IF EXISTS matches");
    },
};
