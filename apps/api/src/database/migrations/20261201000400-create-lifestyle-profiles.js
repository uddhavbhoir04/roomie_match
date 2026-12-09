"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.migration = void 0;
const types_js_1 = require("./types.js");
exports.migration = {
    async up(qi) {
        await (0, types_js_1.sql)(qi, `CREATE TABLE lifestyle_profiles (
        id                      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id                 BIGINT UNSIGNED NOT NULL,
        sleep_time              TIME NULL,
        wakeup_time             TIME NULL,
        cleaning_frequency      ENUM('daily','every_few_days','weekly','rarely') NULL,
        smoking_habit           ENUM('never','outside_only','occasionally','regularly') NULL,
        drinking_habit          ENUM('never','occasionally','socially','regularly') NULL,
        work_mode               ENUM('office','hybrid','remote','night_shift','student','irregular') NULL,
        guest_frequency         ENUM('never','rarely','occasionally','often') NULL,
        party_frequency         ENUM('never','rarely','occasionally','often') NULL,
        noise_preference        ENUM('quiet','moderate','lively') NULL,
        pet_preference          ENUM('have_pets','love_pets','ok_with_pets','no_pets','allergic') NULL,
        privacy_preference      ENUM('very_private','balanced','social') NULL,
        temperature_preference  ENUM('cool','moderate','warm','no_preference') NULL,
        hobbies                 JSON NULL COMMENT 'array of short strings',
        ${types_js_1.TIMESTAMPS},
        PRIMARY KEY (id),
        UNIQUE KEY uq_lifestyle_profiles_user (user_id),
        KEY idx_lifestyle_smoking_drinking (smoking_habit, drinking_habit),
        KEY idx_lifestyle_sleep (sleep_time),
        CONSTRAINT fk_lifestyle_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT chk_lifestyle_hobbies CHECK (hobbies IS NULL OR JSON_TYPE(hobbies) = 'ARRAY')
      ) /*TABLE_OPTIONS*/`);
    },
    async down(qi) {
        await (0, types_js_1.sql)(qi, "DROP TABLE IF EXISTS lifestyle_profiles");
    },
};
