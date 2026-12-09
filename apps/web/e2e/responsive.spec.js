import { expect, test } from "@playwright/test";
import { collectConsoleErrors, expectNoHorizontalOverflow, registerViaApi } from "./helpers";
const WIDTHS = [375, 390, 768, 1280, 1440];
// Runs once (desktop project) and sweeps every width itself.
test.describe("Responsive layouts", () => {
    for (const width of WIDTHS) {
        test(`no horizontal overflow at ${width}px`, async ({ page }) => {
            test.skip(test.info().project.name !== "desktop", "width sweep runs in one project");
            const errors = collectConsoleErrors(page);
            await page.setViewportSize({ width, height: 900 });
            const shots = `e2e/.results/screens/${width}`;
            for (const path of ["/register", "/login"]) {
                await page.goto(path);
                await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
                await expectNoHorizontalOverflow(page);
                await page.screenshot({ path: `${shots}${path.replace("/", "-")}.png`, fullPage: true });
            }
            await registerViaApi(page);
            for (const step of [1]) {
                await page.goto(`/onboarding?step=${step}`);
                await expect(page.getByText(`Step ${step} of 7`)).toBeVisible();
                await expectNoHorizontalOverflow(page);
                await page.screenshot({ path: `${shots}-onboarding-${step}.png`, fullPage: true });
            }
            await page.goto("/profile");
            await expect(page.getByText("Profile completion")).toBeVisible();
            await expectNoHorizontalOverflow(page);
            await page.screenshot({ path: `${shots}-profile.png`, fullPage: true });
            expect(errors).toEqual([]);
        });
    }
});
