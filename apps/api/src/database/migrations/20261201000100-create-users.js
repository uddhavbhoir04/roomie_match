"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.migration = void 0;
const types_js_1 = require("./types.js");
exports.migration = {
    async up(qi) {
        await (0, types_js_1.sql)(qi, `CREATE TABLE users (
        id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        public_id          CHAR(36)        NOT NULL DEFAULT (UUID()),
        full_name          VARCHAR(100)    NOT NULL,
        email              VARCHAR(254)    NOT NULL,
        phone              VARCHAR(16)     NULL COMMENT 'E.164, e.g. +919876543210',
        password_hash      VARCHAR(255)    NOT NULL COMMENT 'bcrypt',
        role               ENUM('user','listing_manager','admin') NOT NULL DEFAULT 'user',
        account_status     ENUM('active','suspended','deactivated') NOT NULL DEFAULT 'active',
        is_email_verified  BOOLEAN         NOT NULL DEFAULT FALSE,
        is_phone_verified  BOOLEAN         NOT NULL DEFAULT FALSE,
        last_login_at      DATETIME        NULL,
        ${types_js_1.TIMESTAMPS},
        deleted_at         DATETIME        NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_users_public_id (public_id),
        UNIQUE KEY uq_users_email (email),
        UNIQUE KEY uq_users_phone (phone),
        KEY idx_users_status (account_status),
        KEY idx_users_deleted_at (deleted_at)
      ) /*TABLE_OPTIONS*/`);
    },
    async down(qi) {
        await (0, types_js_1.sql)(qi, "DROP TABLE IF EXISTS users");
    },
};
