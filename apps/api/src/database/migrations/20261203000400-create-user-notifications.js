"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.migration = void 0;
const types_js_1 = require("./types.js");
/**
 * Private in-app notifications for mutual matches, new messages, and chat activity.
 */
exports.migration = {
    async up(qi) {
        await (0, types_js_1.sql)(qi, `CREATE TABLE user_notifications (
        id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        public_id     CHAR(36)        NOT NULL COMMENT 'UUID exposed by the API as notificationId',
        user_id       BIGINT UNSIGNED NOT NULL,
        type          ENUM('NEW_MATCH','NEW_MESSAGE','CHAT_ACTIVITY') NOT NULL,
        title         VARCHAR(150)    NOT NULL,
        body          VARCHAR(500)    NOT NULL,
        reference_id  CHAR(36)        NULL COMMENT 'public UUID of match or conversation',
        is_read       BOOLEAN         NOT NULL DEFAULT FALSE,
        read_at       DATETIME        NULL,
        ${types_js_1.TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_user_notifications_public_id (public_id),
        KEY idx_user_notifications_user_read (user_id, is_read, id),
        KEY idx_user_notifications_user_created (user_id, created_at),
        CONSTRAINT fk_user_notifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      ) /*TABLE_OPTIONS*/`);
    },
    async down(qi) {
        await (0, types_js_1.sql)(qi, "DROP TABLE IF EXISTS user_notifications");
    },
};
