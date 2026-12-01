import { sql, TIMESTAMPS, type Migration } from "./types.js";

export const migration: Migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE user_locations (
        id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id               BIGINT UNSIGNED NOT NULL,
        city                  VARCHAR(40)     NOT NULL COMMENT 'city slug, see src/config/locations.ts',
        preferred_localities  JSON            NOT NULL COMMENT 'array of locality slugs',
        latitude              DECIMAL(9,6)    NULL,
        longitude             DECIMAL(9,6)    NULL,
        ${TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_user_locations_user (user_id),
        KEY idx_user_locations_city (city),
        KEY idx_user_locations_localities ((CAST(preferred_localities AS CHAR(40) ARRAY))),
        CONSTRAINT fk_user_locations_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT chk_user_locations_localities CHECK (JSON_TYPE(preferred_localities) = 'ARRAY'),
        CONSTRAINT chk_user_locations_lat CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
        CONSTRAINT chk_user_locations_lng CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180)
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS user_locations");
  },
};
