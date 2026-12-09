"use strict";
const { sql, TIMESTAMPS } = require("./types.js");

exports.migration = {
  async up(qi) {
    await sql(
      qi,
      `CREATE TABLE property_listings (
        id                      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        public_id               CHAR(36)        NOT NULL,
        owner_id                BIGINT UNSIGNED NOT NULL,
        title                   VARCHAR(150)    NOT NULL,
        description             TEXT            NOT NULL,
        listing_type            ENUM('ROOM','SHARED_ROOM','PRIVATE_ROOM','ENTIRE_FLAT','FLAT_SHARE') NOT NULL,
        property_type           ENUM('APARTMENT','INDEPENDENT_HOUSE','PG','HOSTEL','OTHER') NOT NULL,
        city                    VARCHAR(40)     NOT NULL,
        locality                VARCHAR(60)     NOT NULL,
        address                 VARCHAR(255)    NOT NULL,
        latitude                DECIMAL(9,6)    NULL,
        longitude               DECIMAL(9,6)    NULL,
        monthly_rent            INT UNSIGNED    NOT NULL,
        security_deposit        INT UNSIGNED    NOT NULL DEFAULT 0,
        maintenance_charges     INT UNSIGNED    NULL,
        available_from          DATE            NOT NULL,
        total_bedrooms          TINYINT UNSIGNED NOT NULL DEFAULT 1,
        total_bathrooms         TINYINT UNSIGNED NOT NULL DEFAULT 1,
        furnishing_status       ENUM('FURNISHED','SEMI_FURNISHED','UNFURNISHED') NOT NULL,
        preferred_tenant_gender ENUM('ANY','FEMALE','MALE') NOT NULL DEFAULT 'ANY',
        occupancy_type          ENUM('SINGLE','SHARED','ANY') NOT NULL DEFAULT 'SHARED',
        status                  ENUM('AVAILABLE','OCCUPIED','INACTIVE') NOT NULL DEFAULT 'AVAILABLE',
        moderation_status       ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
        moderation_reason       VARCHAR(500)    NULL,
        moderated_by            BIGINT UNSIGNED NULL,
        moderated_at            DATETIME        NULL,
        ${TIMESTAMPS},
        deleted_at              DATETIME        NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_property_listings_public_id (public_id),
        KEY idx_property_listings_search (moderation_status, status, city, locality, monthly_rent),
        KEY idx_property_listings_available (moderation_status, status, available_from),
        KEY idx_property_listings_owner (owner_id, deleted_at),
        CONSTRAINT fk_property_listings_owner FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_property_listings_moderator FOREIGN KEY (moderated_by) REFERENCES users (id) ON DELETE SET NULL
      ) /*TABLE_OPTIONS*/`,
    );
  },
  async down(qi) {
    await sql(qi, "DROP TABLE IF EXISTS property_listings");
  },
};
