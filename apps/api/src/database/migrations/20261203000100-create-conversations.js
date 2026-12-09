"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.migration = void 0;
const types_js_1 = require("./types.js");
/**
 * One-to-one conversations tied to a mutual match.
 * `user_one_id < user_two_id` mirrors `matches`; `match_id` is unique so duplicate
 * conversations for the same match are impossible at the database level.
 */
exports.migration = {
    async up(qi) {
        await (0, types_js_1.sql)(qi, `CREATE TABLE conversations (
        id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        public_id        CHAR(36)        NOT NULL COMMENT 'UUID exposed by the API as conversationId',
        match_id         BIGINT UNSIGNED NOT NULL,
        user_one_id      BIGINT UNSIGNED NOT NULL COMMENT 'smaller user id of the pair',
        user_two_id      BIGINT UNSIGNED NOT NULL COMMENT 'larger user id of the pair',
        last_message_id  BIGINT UNSIGNED NULL,
        last_message_at  DATETIME        NULL,
        ${types_js_1.TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_conversations_public_id (public_id),
        UNIQUE KEY uq_conversations_match_id (match_id),
        KEY idx_conversations_user_one (user_one_id, last_message_at),
        KEY idx_conversations_user_two (user_two_id, last_message_at),
        KEY idx_conversations_last_message (last_message_id),
        CONSTRAINT fk_conversations_match FOREIGN KEY (match_id) REFERENCES matches (id) ON DELETE CASCADE,
        CONSTRAINT fk_conversations_one FOREIGN KEY (user_one_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_conversations_two FOREIGN KEY (user_two_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT chk_conversations_order CHECK (user_one_id < user_two_id)
      ) /*TABLE_OPTIONS*/`);
    },
    async down(qi) {
        await (0, types_js_1.sql)(qi, "DROP TABLE IF EXISTS conversations");
    },
};
