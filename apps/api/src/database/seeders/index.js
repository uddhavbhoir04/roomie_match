"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seeders = void 0;
const _20261201000100_demo_users_js_1 = require("./20261201000100-demo-users.js");
const _20261205000100_demo_listings_js_1 = require("./20261205000100-demo-listings.js");
const _20261207000100_seed_membership_plans_js_1 = require("./20261207000100-seed-membership-plans.js");
const _20261208000100_demo_images_js_1 = require("./20261208000100-demo-images.js");
exports.seeders = [
    { name: "20261201000100-demo-users", ..._20261201000100_demo_users_js_1.demoUsersSeeder },
    { name: "20261205000100-demo-listings", ..._20261205000100_demo_listings_js_1.demoListingsSeeder },
    { name: "20261207000100-seed-membership-plans", ..._20261207000100_seed_membership_plans_js_1.membershipPlansSeeder },
    { name: "20261208000100-demo-images", ..._20261208000100_demo_images_js_1.demoImagesSeeder },
];
