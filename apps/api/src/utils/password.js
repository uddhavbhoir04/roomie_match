"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashPassword = hashPassword;
exports.verifyPassword = verifyPassword;
const bcrypt_1 = __importDefault(require("bcrypt"));
const env_js_1 = require("../config/env.js");
async function hashPassword(plain) {
    return bcrypt_1.default.hash(plain, env_js_1.env.BCRYPT_ROUNDS);
}
let dummyHash;
/**
 * Compares a password with a hash. When the user doesn't exist, compares against a dummy hash
 * so response timing doesn't reveal whether an email is registered.
 */
async function verifyPassword(plain, hash) {
    if (!hash) {
        dummyHash ??= bcrypt_1.default.hash("roomiematch-timing-equaliser", env_js_1.env.BCRYPT_ROUNDS);
        await bcrypt_1.default.compare(plain, await dummyHash);
        return false;
    }
    return bcrypt_1.default.compare(plain, hash);
}
