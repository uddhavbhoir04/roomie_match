"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.migration = void 0;
const types_js_1 = require("./types.js");
exports.migration = {
    async up(qi) {
        await (0, types_js_1.sql)(qi, `CREATE TABLE lifestyle_preferences (
        id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id            BIGINT UNSIGNED NOT NULL,
        preference_key     ENUM(
                             'sleep_time','wakeup_time','cleaning_frequency','smoking_habit','drinking_habit',
                             'work_mode','guest_frequency','party_frequency','noise_preference','pet_preference',
                             'privacy_preference','temperature_preference','food_preference',
                             'roommate_gender','roommate_age_range'
                           ) NOT NULL,
        preference_value   JSON NOT NULL COMMENT 'string, array of strings, or {"min":n,"max":n}',
        importance_level   ENUM('flexible','important','very_important') NOT NULL DEFAULT 'important',
        is_non_negotiable  BOOLEAN NOT NULL DEFAULT FALSE,
        ${types_js_1.TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_lifestyle_preferences_user_key (user_id, preference_key),
        KEY idx_lifestyle_preferences_key_nonneg (preference_key, is_non_negotiable),
        CONSTRAINT fk_lifestyle_preferences_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      ) /*TABLE_OPTIONS*/`);
    },
    async down(qi) {
        await (0, types_js_1.sql)(qi, "DROP TABLE IF EXISTS lifestyle_preferences");
    },
};
