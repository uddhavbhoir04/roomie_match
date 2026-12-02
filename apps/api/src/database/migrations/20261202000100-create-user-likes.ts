import { sql, TIMESTAMPS, type Migration } from "./types.js";

/** One row per (from, to) pair: the latest decision. Changing a decision updates the row. */
export const migration: Migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE user_likes (
        id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        from_user_id  BIGINT UNSIGNED NOT NULL,
        to_user_id    BIGINT UNSIGNED NOT NULL,
        action        ENUM('like','pass') NOT NULL,
        ${TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_user_likes_pair (from_user_id, to_user_id),
        KEY idx_user_likes_incoming (to_user_id, action),
        CONSTRAINT fk_user_likes_from FOREIGN KEY (from_user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_user_likes_to FOREIGN KEY (to_user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT chk_user_likes_not_self CHECK (from_user_id <> to_user_id)
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS user_likes");
  },
};
