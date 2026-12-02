import { sql, TIMESTAMPS, type Migration } from "./types.js";

export const migration: Migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE user_saved_profiles (
        id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id        BIGINT UNSIGNED NOT NULL,
        saved_user_id  BIGINT UNSIGNED NOT NULL,
        ${TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_user_saved_profiles_pair (user_id, saved_user_id),
        KEY idx_user_saved_profiles_saved (saved_user_id),
        CONSTRAINT fk_user_saved_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_user_saved_profiles_saved FOREIGN KEY (saved_user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT chk_user_saved_profiles_not_self CHECK (user_id <> saved_user_id)
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS user_saved_profiles");
  },
};
