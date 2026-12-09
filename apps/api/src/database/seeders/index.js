"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seeders = void 0;
const _20261201000100_demo_users_js_1 = require("./20261201000100-demo-users.js");
const _20261205000100_demo_listings_js_1 = require("./20261205000100-demo-listings.js");
exports.seeders = [
    { name: "20261201000100-demo-users", ..._20261201000100_demo_users_js_1.demoUsersSeeder },
    { name: "20261205000100-demo-listings", ..._20261205000100_demo_listings_js_1.demoListingsSeeder },
];
