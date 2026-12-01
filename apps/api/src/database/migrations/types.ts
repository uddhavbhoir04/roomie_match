import type { QueryInterface } from "sequelize";

export interface Migration {
  up: (queryInterface: QueryInterface) => Promise<void>;
  down: (queryInterface: QueryInterface) => Promise<void>;
}

const TABLE_OPTIONS = "ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci";

/** Runs raw DDL. Migrations use SQL so constraints and indexes are explicit and reviewable. */
export async function sql(qi: QueryInterface, statement: string): Promise<void> {
  await qi.sequelize.query(statement.replace("/*TABLE_OPTIONS*/", TABLE_OPTIONS));
}

export const TIMESTAMPS = `
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`;
