"use strict";
const { sql, TIMESTAMPS } = require("./types.js");

exports.migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE property_listing_images (
        id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        public_id     CHAR(36)        NOT NULL,
        listing_id    BIGINT UNSIGNED NOT NULL,
        image_url     VARCHAR(500)    NOT NULL,
        storage_key   VARCHAR(255)    NOT NULL,
        display_order TINYINT UNSIGNED NOT NULL DEFAULT 0,
        ${TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_property_listing_images_public_id (public_id),
        KEY idx_property_listing_images_order (listing_id, display_order),
        CONSTRAINT fk_property_listing_images_listing FOREIGN KEY (listing_id) REFERENCES property_listings (id) ON DELETE CASCADE
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS property_listing_images");
  },
};
