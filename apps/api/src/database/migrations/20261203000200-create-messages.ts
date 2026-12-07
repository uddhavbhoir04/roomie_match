import { sql, TIMESTAMPS, type Migration } from "./types.js";

/**
 * Messages inside a conversation.
 * `client_message_id` provides per-(conversation, sender) idempotency for retries.
 */
export const migration: Migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE messages (
        id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        public_id          CHAR(36)        NOT NULL COMMENT 'UUID exposed by the API as messageId',
        conversation_id    BIGINT UNSIGNED NOT NULL,
        sender_id          BIGINT UNSIGNED NOT NULL,
        message_type       ENUM('TEXT','SYSTEM') NOT NULL DEFAULT 'TEXT',
        message_content    TEXT            NOT NULL,
        client_message_id  CHAR(36)        NULL COMMENT 'optional idempotency key from client',
        is_read            BOOLEAN         NOT NULL DEFAULT FALSE,
        read_at            DATETIME        NULL,
        ${TIMESTAMPS},
        deleted_at         DATETIME        NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_messages_public_id (public_id),
        UNIQUE KEY uq_messages_client_idempotency (conversation_id, sender_id, client_message_id),
        KEY idx_messages_conversation_cursor (conversation_id, id),
        KEY idx_messages_unread (conversation_id, sender_id, is_read),
        CONSTRAINT fk_messages_conversation FOREIGN KEY (conversation_id) REFERENCES conversations (id) ON DELETE CASCADE,
        CONSTRAINT fk_messages_sender FOREIGN KEY (sender_id) REFERENCES users (id) ON DELETE CASCADE
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS messages");
  },
};
