import { expect, type Page } from "@playwright/test";

let counter = 0;
export const uniqueEmail = () => `e2e.${Date.now()}.${++counter}@example.com`;
export const PASSWORD = "SecurePassword123";

export const isoInDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** Console errors, ignoring the browser's own "Failed to load resource" lines for expected 401/404 API responses. */
export function collectConsoleErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const text = m.text();
    if (/Failed to load resource: the server responded with a status of (401|404)/.test(text)) return;
    errors.push(text);
  });
  return errors;
}

export async function registerViaUi(page: Page, opts: { fullName?: string; email?: string } = {}) {
  const email = opts.email ?? uniqueEmail();
  await page.goto("/register");
  await page.getByLabel("Full name").fill(opts.fullName ?? "Asha Verma");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/Mobile number/).fill("");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password").fill(PASSWORD);
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding\?step=1/);
  return { email };
}

/** The API the web build talks to (NEXT_PUBLIC_API_URL). The web app calls it cross-origin. */
export const API_URL = (process.env.E2E_API_URL ?? "http://localhost:4000/api").replace(/\/$/, "");

/** Registers through the API; the browser context receives the refresh cookie (same site: localhost). */
export async function registerViaApi(page: Page, fullName = "Ravi Iyer") {
  const email = uniqueEmail();
  const res = await page.request.post(`${API_URL}/v1/auth/register`, { data: { fullName, email, password: PASSWORD } });
  expect(res.status()).toBe(201);
  return { email };
}

/** Click an option card / chip inside a labelled group (fieldset legend). */
export async function pick(page: Page, group: string | RegExp, option: string) {
  await page.getByRole("group", { name: group }).getByText(option, { exact: true }).click();
}

export async function cont(page: Page) {
  await page.getByRole("button", { name: /^(Continue|Finish profile)/ }).click();
}

export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "page should not scroll horizontally").toBeLessThanOrEqual(0);
}

/** Full-page screenshot once step transitions have settled (for visual review). */
export async function snap(page: Page, name: string, project: string) {
  await page.waitForTimeout(400);
  await page.screenshot({ path: `e2e/.results/screens/journey-${project}-${name}.png`, fullPage: true });
}
