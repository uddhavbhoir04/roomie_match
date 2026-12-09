"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TIMESTAMPS = void 0;
exports.sql = sql;
const TABLE_OPTIONS = "ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci";
/** Runs raw DDL. Migrations use SQL so constraints and indexes are explicit and reviewable. */
async function sql(qi, statement) {
    await qi.sequelize.query(statement.replace("/*TABLE_OPTIONS*/", TABLE_OPTIONS));
}
exports.TIMESTAMPS = `
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`;
