"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const index_js_1 = require("../src/models/index.js");
(0, vitest_1.beforeEach)(async () => {
    // Every child table cascades from users, so this clears all Phase 2 data.
    await index_js_1.sequelize.query("DELETE FROM users");
});
(0, vitest_1.afterAll)(async () => {
    await index_js_1.sequelize.close();
});
