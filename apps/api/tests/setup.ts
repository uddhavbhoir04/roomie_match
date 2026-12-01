import { afterAll, beforeEach } from "vitest";

import { sequelize } from "../src/models/index.js";

beforeEach(async () => {
  // Every child table cascades from users, so this clears all Phase 2 data.
  await sequelize.query("DELETE FROM users");
});

afterAll(async () => {
  await sequelize.close();
});
