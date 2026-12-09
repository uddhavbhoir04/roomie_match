"use strict";
const { env } = require("../config/env.js");
const { connectDatabase, disconnectDatabase } = require("./sequelize.js");
const { User } = require("../models/index.js");
const { hashPassword } = require("../utils/password.js");

/**
 * Secure initial admin/super_admin creation CLI.
 * Reads ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME, and optional ADMIN_ROLE (default: super_admin)
 * from environment variables — never hardcodes credentials.
 */
async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_NAME?.trim() || "RoomieMatch Admin";
  const role = process.env.ADMIN_ROLE === "admin" ? "admin" : "super_admin";

  if (!email || !password || password.length < 12) {
    // eslint-disable-next-line no-console
    console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (min 12 chars) in environment variables.");
    process.exit(1);
  }

  await connectDatabase();
  const existing = await User.findOne({ where: { email } });
  if (existing) {
    await existing.update({ role, accountStatus: "active", isEmailVerified: true });
    // eslint-disable-next-line no-console
    console.log(`Updated existing user ${email} to role=${role}`);
  } else {
    const passwordHash = await hashPassword(password, env.BCRYPT_ROUNDS);
    await User.create({
      fullName,
      email,
      passwordHash,
      role,
      accountStatus: "active",
      isEmailVerified: true,
    });
    // eslint-disable-next-line no-console
    console.log(`Created ${role} account for ${email}`);
  }
  await disconnectDatabase();
}

main().catch(async (err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
