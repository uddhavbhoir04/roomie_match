"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.migration = void 0;
const types_js_1 = require("./types.js");
/**
 * Per-participant conversation settings: last read pointer, mute flag, and
 * per-user inbox hide timestamp (so deleting/hiding never deletes shared history).
 */
exports.migration = {
    async up(qi) {
        await (0, types_js_1.sql)(qi, `CREATE TABLE conversation_user_settings (
        id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        conversation_id       BIGINT UNSIGNED NOT NULL,
        user_id               BIGINT UNSIGNED NOT NULL,
        last_read_message_id  BIGINT UNSIGNED NULL,
        muted                 BOOLEAN         NOT NULL DEFAULT FALSE,
        hidden_at             DATETIME        NULL,
        ${types_js_1.TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_conv_user_settings (conversation_id, user_id),
        KEY idx_conv_user_settings_user (user_id, hidden_at),
        CONSTRAINT fk_conv_settings_conv FOREIGN KEY (conversation_id) REFERENCES conversations (id) ON DELETE CASCADE,
        CONSTRAINT fk_conv_settings_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_conv_settings_last_read FOREIGN KEY (last_read_message_id) REFERENCES messages (id) ON DELETE SET NULL
      ) /*TABLE_OPTIONS*/`);
    },
    async down(qi) {
        await (0, types_js_1.sql)(qi, "DROP TABLE IF EXISTS conversation_user_settings");
    },
};
