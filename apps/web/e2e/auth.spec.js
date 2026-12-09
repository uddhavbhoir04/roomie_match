import { expect, test } from "@playwright/test";
import { collectConsoleErrors, PASSWORD, registerViaUi, uniqueEmail } from "./helpers";
test.describe("Authentication", () => {
    test("protected routes redirect anonymous users to login with ?next", async ({ page }) => {
        await page.goto("/profile");
        await expect(page).toHaveURL(/\/login\?next=%2Fprofile$/);
        await page.goto("/onboarding");
        await expect(page).toHaveURL(/\/login\?next=%2Fonboarding/);
    });
    test("registration validates fields on the client", async ({ page }) => {
        await page.goto("/register");
        await page.getByRole("button", { name: "Create account" }).click();
        await expect(page.getByText("Enter your full name")).toBeVisible();
        await expect(page.getByText("Enter your email address")).toBeVisible();
        await expect(page.getByText("Use at least 8 characters")).toBeVisible();
        await expect(page.getByText("Please accept the Terms and Privacy Policy")).toBeVisible();
        await page.getByLabel("Password", { exact: true }).fill("weakpassword");
        await page.getByLabel("Confirm password").fill("different");
        await page.getByLabel(/Mobile number/).fill("12345");
        await page.getByRole("button", { name: "Create account" }).click();
        await expect(page.getByText("Include at least one letter and one number")).toBeVisible();
        await expect(page.getByText("Passwords don't match")).toBeVisible();
        await expect(page.getByText("Enter a valid 10-digit Indian mobile number")).toBeVisible();
        await expect(page.getByText("Password strength:")).toBeVisible();
    });
    test("password visibility toggle", async ({ page }) => {
        await page.goto("/register");
        const pw = page.getByLabel("Password", { exact: true });
        await pw.fill("Secret123");
        await expect(pw).toHaveAttribute("type", "password");
        await page.getByRole("button", { name: "Show password" }).first().click();
        await expect(pw).toHaveAttribute("type", "text");
    });
    test("public pages show the signed-in state (home, reload, other pages) and signed-out state", async ({ page }) => {
        const errors = collectConsoleErrors(page);
        const header = page.getByRole("banner");
        await page.goto("/");
        await expect(header.getByRole("link", { name: "Login" }).or(page.getByRole("button", { name: "Open menu" })).first()).toBeVisible();
        await registerViaUi(page, { fullName: "Asha Verma" });
        // Client-side navigation home, then a full reload: both must still show the session.
        await page.getByRole("link", { name: "RoomieMatch home" }).first().click();
        await expect(page).toHaveURL(/\/$/);
        const openApp = async () => {
            const mobile = (page.viewportSize()?.width ?? 1280) < 640;
            if (mobile) {
                await page.getByRole("button", { name: "Open menu" }).click();
                await expect(page.getByRole("dialog").getByRole("link", { name: /Open app/ })).toBeVisible();
                await expect(page.getByRole("dialog").getByRole("link", { name: "Login" })).toHaveCount(0);
                await page.keyboard.press("Escape");
            }
            else {
                await expect(header.getByRole("link", { name: /Open app/ })).toBeVisible();
                await expect(header.getByRole("link", { name: "Login" })).toHaveCount(0);
            }
        };
        await openApp();
        await page.reload();
        await openApp();
        await page.goto("/about");
        await openApp();
        expect(errors).toEqual([]);
    });
    test("register → onboarding; session survives reload; no tokens in web storage", async ({ page }) => {
        const errors = collectConsoleErrors(page);
        await registerViaUi(page);
        const storage = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
        expect(storage).not.toMatch(/eyJ[A-Za-z0-9_-]+\./); // no JWTs
        expect(storage.toLowerCase()).not.toContain("token");
        const cookies = await page.context().cookies();
        const refresh = cookies.find((c) => c.name === "rm_refresh");
        expect(refresh?.httpOnly).toBe(true);
        expect(refresh?.path).toBe("/api/v1/auth");
        expect(await page.evaluate(() => document.cookie)).not.toContain("rm_refresh");
        await page.reload();
        await expect(page).toHaveURL(/\/onboarding/);
        await expect(page.getByRole("heading", { name: "About you" })).toBeVisible();
        expect(errors).toEqual([]);
    });
    test("duplicate email shows a field error from the API", async ({ page, browser }) => {
        const { email } = await registerViaUi(page);
        const fresh = await browser.newContext({ baseURL: test.info().project.use.baseURL });
        const p2 = await fresh.newPage();
        await p2.goto("/register");
        await p2.getByLabel("Full name").fill("Second Person");
        await p2.getByLabel("Email").fill(email);
        await p2.getByLabel("Password", { exact: true }).fill(PASSWORD);
        await p2.getByLabel("Confirm password").fill(PASSWORD);
        await p2.getByRole("checkbox", { name: /I agree/ }).check();
        await p2.getByRole("button", { name: "Create account" }).click();
        await expect(p2.getByText("Email is already registered")).toBeVisible();
        await expect(p2.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
        await fresh.close();
    });
    test("login: wrong password is generic; correct password routes incomplete profile to onboarding", async ({ page, browser }) => {
        const { email } = await registerViaUi(page);
        const ctx = await browser.newContext({ baseURL: test.info().project.use.baseURL });
        const p = await ctx.newPage();
        await p.goto("/login");
        await p.getByLabel("Email").fill(email);
        await p.getByLabel("Password", { exact: true }).fill("WrongPassword1");
        await p.getByRole("button", { name: "Log in" }).click();
        await expect(p.getByRole("alert").filter({ hasText: "don't match" })).toBeVisible();
        await p.getByLabel("Password", { exact: true }).fill(PASSWORD);
        await p.getByRole("button", { name: "Log in" }).click();
        await expect(p).toHaveURL(/\/onboarding/);
        await ctx.close();
    });
    test("unknown email gets the same generic message", async ({ page }) => {
        await page.goto("/login");
        await page.getByLabel("Email").fill(uniqueEmail());
        await page.getByLabel("Password", { exact: true }).fill("WrongPassword1");
        await page.getByRole("button", { name: "Log in" }).click();
        await expect(page.getByRole("alert").filter({ hasText: "don't match" })).toBeVisible();
    });
});
