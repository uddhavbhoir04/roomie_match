"use strict";
const { sql, TIMESTAMPS } = require("./types.js");

const SEED_AMENITIES = [
  ["WIFI", "wifi"],
  ["AIR_CONDITIONING", "wind"],
  ["WASHING_MACHINE", "shirt"],
  ["REFRIGERATOR", "snowflake"],
  ["PARKING", "car"],
  ["LIFT", "arrow-up-down"],
  ["POWER_BACKUP", "zap"],
  ["WATER_SUPPLY", "droplets"],
  ["HOUSEKEEPING", "sparkles"],
  ["BALCONY", "sun"],
  ["SECURITY", "shield-check"],
  ["GYM", "dumbbell"],
  ["SWIMMING_POOL", "waves"],
  ["FURNISHED", "sofa"],
  ["KITCHEN", "utensils"],
];

exports.migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE property_amenities (
        id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
        name       VARCHAR(60)  NOT NULL,
        icon       VARCHAR(60)  NULL,
        is_active  BOOLEAN      NOT NULL DEFAULT TRUE,
        ${TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_property_amenities_name (name)
      ) /*TABLE_OPTIONS*/`,
    );
    await sql(
      qi,
      `CREATE TABLE property_listing_amenities (
        id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        listing_id BIGINT UNSIGNED NOT NULL,
        amenity_id INT UNSIGNED    NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_property_listing_amenity (listing_id, amenity_id),
        KEY idx_property_listing_amenities_amenity (amenity_id),
        CONSTRAINT fk_pla_listing FOREIGN KEY (listing_id) REFERENCES property_listings (id) ON DELETE CASCADE,
        CONSTRAINT fk_pla_amenity FOREIGN KEY (amenity_id) REFERENCES property_amenities (id) ON DELETE CASCADE
      ) /*TABLE_OPTIONS*/`,
    );
    const values = SEED_AMENITIES.map(([name, icon]) => `('${name}', '${icon}', TRUE)`).join(", ");
    await sql(qi, `INSERT IGNORE INTO property_amenities (name, icon, is_active) VALUES ${values}`);
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS property_listing_amenities");
    await sql(qi, "DROP TABLE IF EXISTS property_amenities");
  },
};
