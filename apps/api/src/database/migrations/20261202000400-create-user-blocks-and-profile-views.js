"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.migration = void 0;
const types_js_1 = require("./types.js");
exports.migration = {
    async up(qi) {
        await (0, types_js_1.sql)(qi, `CREATE TABLE user_blocks (
        id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        blocker_user_id  BIGINT UNSIGNED NOT NULL,
        blocked_user_id  BIGINT UNSIGNED NOT NULL,
        ${types_js_1.TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_user_blocks_pair (blocker_user_id, blocked_user_id),
        KEY idx_user_blocks_blocked (blocked_user_id),
        CONSTRAINT fk_user_blocks_blocker FOREIGN KEY (blocker_user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_user_blocks_blocked FOREIGN KEY (blocked_user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT chk_user_blocks_not_self CHECK (blocker_user_id <> blocked_user_id)
      ) /*TABLE_OPTIONS*/`);
        // One row per (viewer, viewed) pair, so repeat views never inflate "profiles viewed".
        await (0, types_js_1.sql)(qi, `CREATE TABLE user_profile_views (
        id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        viewer_user_id   BIGINT UNSIGNED NOT NULL,
        viewed_user_id   BIGINT UNSIGNED NOT NULL,
        view_count       INT UNSIGNED    NOT NULL DEFAULT 1,
        first_viewed_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_viewed_at   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
        ${types_js_1.TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_user_profile_views_pair (viewer_user_id, viewed_user_id),
        KEY idx_user_profile_views_viewed (viewed_user_id),
        CONSTRAINT fk_user_profile_views_viewer FOREIGN KEY (viewer_user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_user_profile_views_viewed FOREIGN KEY (viewed_user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT chk_user_profile_views_not_self CHECK (viewer_user_id <> viewed_user_id)
      ) /*TABLE_OPTIONS*/`);
    },
    async down(qi) {
        await (0, types_js_1.sql)(qi, "DROP TABLE IF EXISTS user_profile_views");
        await (0, types_js_1.sql)(qi, "DROP TABLE IF EXISTS user_blocks");
    },
};
