"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.migration = void 0;
const types_js_1 = require("./types.js");
exports.migration = {
    async up(qi) {
        await (0, types_js_1.sql)(qi, `CREATE TABLE refresh_tokens (
        id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id               BIGINT UNSIGNED NOT NULL,
        token_hash            CHAR(64)        NOT NULL COMMENT 'SHA-256 of the opaque token; raw token never stored',
        family_id             CHAR(36)        NOT NULL COMMENT 'all rotations of one login session',
        expires_at            DATETIME        NOT NULL,
        revoked_at            DATETIME        NULL,
        replaced_by_token_id  BIGINT UNSIGNED NULL,
        created_by_ip         VARCHAR(45)     NULL,
        user_agent            VARCHAR(255)    NULL,
        created_at            DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at            DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_refresh_tokens_hash (token_hash),
        KEY idx_refresh_tokens_family (family_id),
        KEY idx_refresh_tokens_user (user_id, revoked_at),
        KEY idx_refresh_tokens_expires (expires_at),
        CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      ) /*TABLE_OPTIONS*/`);
    },
    async down(qi) {
        await (0, types_js_1.sql)(qi, "DROP TABLE IF EXISTS refresh_tokens");
    },
};
