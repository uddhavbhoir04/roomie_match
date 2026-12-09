"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeIndianMobile = normalizeIndianMobile;
/**
 * Normalises an Indian mobile number to E.164 (+91XXXXXXXXXX).
 * Accepts "9876543210", "09876543210", "+91 98765 43210", "91-9876543210".
 * Returns null when the input is not a valid Indian mobile number (must start with 6–9).
 */
function normalizeIndianMobile(input) {
    const digits = input.replace(/[\s\-().]/g, "");
    const match = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(digits);
    return match ? `+91${match[1]}` : null;
}
