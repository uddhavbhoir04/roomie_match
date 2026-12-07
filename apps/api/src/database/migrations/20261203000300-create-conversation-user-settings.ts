import { sql, TIMESTAMPS, type Migration } from "./types.js";

/**
 * Per-participant conversation settings: last read pointer, mute flag, and
 * per-user inbox hide timestamp (so deleting/hiding never deletes shared history).
 */
export const migration: Migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE conversation_user_settings (
        id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        conversation_id       BIGINT UNSIGNED NOT NULL,
        user_id               BIGINT UNSIGNED NOT NULL,
        last_read_message_id  BIGINT UNSIGNED NULL,
        muted                 BOOLEAN         NOT NULL DEFAULT FALSE,
        hidden_at             DATETIME        NULL,
        ${TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_conv_user_settings (conversation_id, user_id),
        KEY idx_conv_user_settings_user (user_id, hidden_at),
        CONSTRAINT fk_conv_settings_conv FOREIGN KEY (conversation_id) REFERENCES conversations (id) ON DELETE CASCADE,
        CONSTRAINT fk_conv_settings_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_conv_settings_last_read FOREIGN KEY (last_read_message_id) REFERENCES messages (id) ON DELETE SET NULL
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS conversation_user_settings");
  },
};
