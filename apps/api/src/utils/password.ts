import bcrypt from "bcrypt";

import { env } from "../config/env.js";

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, env.BCRYPT_ROUNDS);
}

let dummyHash: Promise<string> | undefined;

/**
 * Compares a password with a hash. When the user doesn't exist, compares against a dummy hash
 * so response timing doesn't reveal whether an email is registered.
 */
export async function verifyPassword(plain: string, hash: string | null | undefined): Promise<boolean> {
  if (!hash) {
    dummyHash ??= bcrypt.hash("roomiematch-timing-equaliser", env.BCRYPT_ROUNDS);
    await bcrypt.compare(plain, await dummyHash);
    return false;
  }
  return bcrypt.compare(plain, hash);
}
