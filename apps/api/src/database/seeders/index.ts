import { demoUsersSeeder } from "./20261201000100-demo-users.js";

export interface Seeder {
  up: () => Promise<void>;
  down: () => Promise<void>;
}

export const seeders: Array<{ name: string } & Seeder> = [
  { name: "20261201000100-demo-users", ...demoUsersSeeder },
];
