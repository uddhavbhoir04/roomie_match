import { describe, expect, it } from "vitest";
import { normalizeIndianMobile, passwordStrength, safeNextPath } from "./validation";
describe("validation helpers", () => {
    it("normalises Indian mobiles like the backend", () => {
        expect(normalizeIndianMobile("98765 43210")).toBe("+919876543210");
        expect(normalizeIndianMobile("+91-9876543210")).toBe("+919876543210");
        expect(normalizeIndianMobile("09876543210")).toBe("+919876543210");
        expect(normalizeIndianMobile("5876543210")).toBeNull();
        expect(normalizeIndianMobile("12345")).toBeNull();
    });
    it("only allows safe internal redirect targets", () => {
        expect(safeNextPath("/profile")).toBe("/profile");
        expect(safeNextPath("/onboarding?step=3")).toBe("/onboarding?step=3");
        expect(safeNextPath("//evil.example")).toBeNull();
        expect(safeNextPath("/\\evil.example")).toBeNull();
        expect(safeNextPath("https://evil.example")).toBeNull();
        expect(safeNextPath("/login")).toBeNull();
        expect(safeNextPath(null)).toBeNull();
    });
    it("rates password strength", () => {
        expect(passwordStrength("").score).toBe(0);
        expect(passwordStrength("abcdefgh").score).toBeLessThanOrEqual(1);
        expect(passwordStrength("Secure#Password123").score).toBe(4);
    });
});
