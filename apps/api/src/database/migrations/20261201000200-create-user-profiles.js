"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.migration = void 0;
const types_js_1 = require("./types.js");
exports.migration = {
    async up(qi) {
        await (0, types_js_1.sql)(qi, `CREATE TABLE user_profiles (
        id                             BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
        user_id                        BIGINT UNSIGNED  NOT NULL,
        profile_image                  VARCHAR(500)     NULL,
        age                            TINYINT UNSIGNED NULL,
        gender                         ENUM('female','male','non_binary','prefer_not_to_say') NULL,
        occupation                     VARCHAR(100)     NULL,
        company_name                   VARCHAR(120)     NULL,
        bio                            VARCHAR(500)     NULL,
        food_preference                ENUM('vegetarian','eggetarian','non_vegetarian','vegan','jain','no_preference') NULL,
        move_in_date                   DATE             NULL,
        room_requirement               ENUM('looking_for_room','have_room','either') NULL,
        budget_min                     INT UNSIGNED     NULL COMMENT 'INR (whole rupees) per month',
        budget_max                     INT UNSIGNED     NULL COMMENT 'INR (whole rupees) per month',
        profile_completion_percentage  TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'server-computed',
        ${types_js_1.TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_user_profiles_user (user_id),
        KEY idx_user_profiles_budget (budget_min, budget_max),
        KEY idx_user_profiles_move_in (move_in_date),
        KEY idx_user_profiles_completion (profile_completion_percentage),
        CONSTRAINT fk_user_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT chk_user_profiles_age CHECK (age IS NULL OR age BETWEEN 18 AND 99),
        CONSTRAINT chk_user_profiles_budget CHECK (budget_min IS NULL OR budget_max IS NULL OR budget_min <= budget_max),
        CONSTRAINT chk_user_profiles_completion CHECK (profile_completion_percentage <= 100)
      ) /*TABLE_OPTIONS*/`);
    },
    async down(qi) {
        await (0, types_js_1.sql)(qi, "DROP TABLE IF EXISTS user_profiles");
    },
};
