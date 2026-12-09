import { expect, request as playwrightRequest, test } from "@playwright/test";
import { API_URL, collectConsoleErrors, expectNoHorizontalOverflow, isoInDays, PASSWORD, uniqueEmail } from "./helpers";
/**
 * Phase 3B against the REAL stack (web + API + MySQL). Fictional users are created through the API.
 * Isolation: each test gets its own neighbourhood AND a budget band unique to this run, so users
 * from other tests or earlier runs never pass the server's location/budget hard constraints.
 */
let bandCounter = 0;
/** A ₹400-wide budget band no earlier run (or other test in this run) uses. */
function uniqueBudget() {
    const k = (Math.floor(Date.now() / 1000) * 4 + bandCounter++) % 490; // API max budget is ₹5,00,000
    const min = 5_000 + k * 1_000;
    return { budgetMin: min, budgetMax: min + 400 };
}
const baseLifestyle = {
    sleepTime: "23:00",
    wakeUpTime: "07:00",
    cleaningFrequency: "daily",
    smokingHabit: "never",
    drinkingHabit: "occasionally",
    workMode: "hybrid",
    guestFrequency: "rarely",
    partyFrequency: "rarely",
    noisePreference: "quiet",
    petPreference: "ok_with_pets",
    privacyPreference: "balanced",
    hobbies: ["travel", "movies"],
};
const relaxedPreferences = [
    { preferenceKey: "temperature_preference", preferenceValue: ["cool", "moderate", "warm", "no_preference"], importanceLevel: "flexible" },
    { preferenceKey: "roommate_gender", preferenceValue: "any", importanceLevel: "flexible" },
    { preferenceKey: "roommate_age_range", preferenceValue: { min: 18, max: 99 }, importanceLevel: "flexible" },
];
async function seedUser(api, fullName, locality, budget, lifestyle = {}) {
    const email = uniqueEmail();
    const reg = await api.post(`${API_URL}/v1/auth/register`, { data: { fullName, email, password: PASSWORD } });
    expect(reg.status(), await reg.text()).toBe(201);
    const { data } = await reg.json();
    const headers = { Authorization: `Bearer ${data.accessToken}` };
    const profile = await api.post(`${API_URL}/v1/profile`, {
        headers,
        data: {
            age: 27,
            gender: "male",
            occupation: "Product designer",
            companyName: "Example Studio",
            bio: "Fictional e2e profile.",
            foodPreference: "vegetarian",
            roomRequirement: "either",
            moveInDate: isoInDays(30),
            ...budget,
            city: "mumbai",
            preferredLocalities: [locality],
        },
    });
    expect(profile.status(), await profile.text()).toBeLessThan(300);
    const life = await api.post(`${API_URL}/v1/lifestyle`, { headers, data: { ...baseLifestyle, ...lifestyle } });
    expect(life.status(), await life.text()).toBeLessThan(300);
    const prefs = await api.post(`${API_URL}/v1/lifestyle/preferences`, { headers, data: { preferences: relaxedPreferences } });
    expect(prefs.status(), await prefs.text()).toBe(200);
    return { email, token: data.accessToken, userId: data.user.id };
}
async function like(api, from, to) {
    const res = await api.post(`${API_URL}/v1/discovery/action`, {
        headers: { Authorization: `Bearer ${from.token}` },
        data: { targetUserId: to.userId, action: "LIKE" },
    });
    expect(res.status(), await res.text()).toBe(200);
}
async function login(page, email) {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
}
const LOCALITIES = { desktop: ["khar", "juhu"], mobile: ["dadar", "worli"] };
const topCard = (page) => page.getByTestId("swipe-card").last();
/** Drag the top card horizontally — with the mouse, or with real touch events on the mobile project. */
async function swipe(page, direction, touch) {
    const box = (await topCard(page).boundingBox());
    const startX = box.x + box.width / 2;
    const y = box.y + Math.min(box.height / 2, 220);
    const endX = startX + direction * 260;
    if (!touch) {
        await page.mouse.move(startX, y);
        await page.mouse.down();
        for (let i = 1; i <= 12; i++)
            await page.mouse.move(startX + ((endX - startX) * i) / 12, y);
        await page.mouse.up();
        return;
    }
    const cdp = await page.context().newCDPSession(page);
    const point = (x) => [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: point(startX) });
    for (let i = 1; i <= 12; i++)
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: point(startX + ((endX - startX) * i) / 12) });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
}
test.describe("Discovery & matching", () => {
    test("swipe, like, mutual match, save, pass, filters and matches", async ({ page }, info) => {
        const project = info.project.name;
        const locality = `${LOCALITIES[project][0]}`;
        const touch = project === "mobile";
        const errors = collectConsoleErrors(page);
        const api = await playwrightRequest.newContext();
        // Fictional cast: Ayaan mirrors the viewer (highest score), Neel differs a little, Tara more.
        const budget = uniqueBudget();
        const viewer = await seedUser(api, "Zoya Kapoor", locality, budget);
        await seedUser(api, "Ayaan Mehta", locality, budget);
        const neel = await seedUser(api, "Neel Joshi", locality, budget, { cleaningFrequency: "every_few_days" });
        await seedUser(api, "Tara Rao", locality, budget, { cleaningFrequency: "weekly", partyFrequency: "occasionally", noisePreference: "moderate" });
        await like(api, neel, viewer); // Neel already likes Zoya → liking him back is a mutual match.
        await login(page, viewer.email);
        await expect(page).toHaveURL(/\/discover$/); // HOME_ROUTE for complete profiles
        await expect(page.getByRole("heading", { name: "Find your compatible flatmate." })).toBeVisible();
        await expect(page.getByText("3 compatible flatmates to review")).toBeVisible();
        await expect(topCard(page).getByRole("heading", { name: "Ayaan M., 27" })).toBeVisible();
        await page.screenshot({ path: `e2e/.results/screens/discover-${project}.png`, fullPage: true });
        // 1. Swipe right (mouse or touch) → LIKE, no match → next card only after the server confirms.
        const likeResponse = page.waitForResponse((r) => r.url().includes("/v1/discovery/action") && r.request().method() === "POST");
        await swipe(page, 1, touch);
        const body = (await (await likeResponse).request().postDataJSON());
        expect(body.action).toBe("LIKE");
        await expect(topCard(page).getByRole("heading", { name: "Neel J., 27" })).toBeVisible();
        await expect(page.getByRole("dialog")).toHaveCount(0);
        // 2. Like button on Neel → the server reports a mutual match → match screen.
        await page.getByRole("button", { name: "Like Neel J." }).click();
        const dialog = page.getByRole("dialog");
        await expect(dialog.getByRole("heading", { name: "It's a Match!" })).toBeVisible();
        await expect(dialog.getByText(/% compatible with Neel J\./)).toBeVisible();
        await page.waitForTimeout(400); // entrance animation
        expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth), "match dialog fits the screen").toBeLessThanOrEqual(0);
        await page.screenshot({ path: `e2e/.results/screens/match-modal-${project}.png` });
        await dialog.getByRole("link", { name: /Start conversation/ }).click();
        await expect(page).toHaveURL(/\/matches\/[0-9a-f-]{36}$/);
        await expect(page.getByRole("heading", { level: 1, name: "Neel J., 27" })).toBeVisible();
        await expect(page.getByText("Example Studio")).toBeVisible(); // company only after a match
        await expect(page.getByRole("button", { name: /Start conversation/ })).toBeDisabled();
        await page.screenshot({ path: `e2e/.results/screens/match-detail-${project}.png`, fullPage: true });
        // 3. Back to discover: Tara. Save her, open the full profile, then pass with the keyboard / swipe.
        await page.getByRole("link", { name: "Discover" }).first().click();
        await expect(topCard(page).getByRole("heading", { name: "Tara R., 27" })).toBeVisible();
        await page.getByRole("button", { name: "Save Tara R." }).click();
        await expect(page.getByRole("button", { name: "Remove Tara R. from saved" })).toHaveAttribute("aria-pressed", "true");
        await page.getByRole("link", { name: "View Tara R.'s full profile" }).click();
        await expect(page.getByRole("heading", { level: 1, name: "Tara R., 27" })).toBeVisible();
        await expect(page.getByText("Why you match").filter({ visible: true }).first()).toBeVisible();
        await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();
        expect(await page.locator("body").innerText()).not.toMatch(/@example\.com/);
        await page.screenshot({ path: `e2e/.results/screens/profile-${project}.png`, fullPage: true });
        await page.getByRole("button", { name: "Back" }).click();
        await expect(topCard(page).getByRole("heading", { name: "Tara R., 27" })).toBeVisible();
        if (touch)
            await swipe(page, -1, true);
        else
            await page.keyboard.press("ArrowLeft");
        await expect(page.getByRole("heading", { name: "You've seen everyone for now" })).toBeVisible();
        // Undo the pass → Tara comes back; liking her changes the decision server-side.
        await page.getByRole("button", { name: "Undo pass on Tara R." }).click();
        await expect(topCard(page).getByRole("heading", { name: "Tara R., 27" })).toBeVisible();
        await page.getByRole("button", { name: "Pass on Tara R." }).click();
        await expect(page.getByRole("heading", { name: "You've seen everyone for now" })).toBeVisible();
        // 4. Filters → nothing matches → reset.
        await page.goto("/discover/filters");
        await page.getByRole("group", { name: "Smoking" }).first().getByText("Regularly", { exact: true }).click();
        await expect(page.getByText("1 active")).toBeVisible();
        await page.getByRole("button", { name: "Apply filters" }).click();
        await expect(page).toHaveURL(/\/discover$/);
        await expect(page.getByRole("heading", { name: "No flatmates match these filters" })).toBeVisible();
        await page.getByRole("button", { name: "Reset filters" }).click();
        await expect(page.getByRole("heading", { name: "You've seen everyone for now" })).toBeVisible();
        // 5. Matches and saved lists come from the real API.
        await page.goto("/matches");
        await expect(page.getByRole("link", { name: "Neel J., 27" })).toBeVisible();
        await page.goto("/saved-profiles");
        await expect(page.getByRole("link", { name: "Tara R., 27" })).toBeVisible();
        await page.getByRole("button", { name: "Remove Tara R. from saved" }).click();
        await expect(page.getByRole("heading", { name: "Nothing saved yet" })).toBeVisible();
        await api.dispose();
        expect(errors).toEqual([]);
    });
    test("incomplete profiles are sent to onboarding; signed-out users to login", async ({ page }) => {
        const errors = collectConsoleErrors(page);
        await page.goto("/matches");
        await expect(page).toHaveURL(/\/login\?next=%2Fmatches$/);
        const api = await playwrightRequest.newContext();
        const email = uniqueEmail();
        const reg = await api.post(`${API_URL}/v1/auth/register`, { data: { fullName: "Kiran Shah", email, password: PASSWORD } });
        expect(reg.status()).toBe(201);
        await api.dispose();
        await login(page, email);
        await expect(page).toHaveURL(/\/onboarding/);
        await page.goto("/discover");
        await expect(page).toHaveURL(/\/onboarding/);
        expect(errors).toEqual([]);
    });
});
const WIDTHS = [375, 390, 768, 1280, 1440];
test.describe("Matching screens — responsive", () => {
    test("no horizontal overflow on any matching screen", async ({ page }, info) => {
        test.skip(info.project.name !== "desktop", "width sweep runs in one project");
        const errors = collectConsoleErrors(page);
        const api = await playwrightRequest.newContext();
        const locality = LOCALITIES.desktop[1];
        const budget = uniqueBudget();
        const viewer = await seedUser(api, "Rhea Pillai", locality, budget);
        const a = await seedUser(api, "Omar Siddiqui", locality, budget);
        const b = await seedUser(api, "Vivek Nair", locality, budget, { workMode: "remote" });
        await like(api, a, viewer);
        await like(api, viewer, a); // match
        await api.post(`${API_URL}/v1/saved-profiles/${b.userId}`, { headers: { Authorization: `Bearer ${viewer.token}` } });
        await login(page, viewer.email);
        await expect(page).toHaveURL(/\/discover$/);
        await page.goto("/matches");
        await page.getByRole("link", { name: "Omar S., 27" }).click();
        await expect(page).toHaveURL(/\/matches\/[0-9a-f-]{36}$/);
        const matchPath = new URL(page.url()).pathname;
        const pages = [
            ["discover", "/discover", "Find your compatible flatmate."],
            ["filters", "/discover/filters", "Filters"],
            ["profile", `/discover/profile/${b.userId}`, "Vivek N., 27"],
            ["matches", "/matches", "Your matches"],
            ["match", matchPath, "Omar S., 27"],
            ["saved", "/saved-profiles", "Saved profiles"],
        ];
        for (const width of WIDTHS) {
            await page.setViewportSize({ width, height: 900 });
            for (const [name, path, heading] of pages) {
                await page.goto(path);
                await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
                await page.waitForTimeout(250);
                await expectNoHorizontalOverflow(page);
                await page.screenshot({ path: `e2e/.results/screens/${width}-${name}.png`, fullPage: true });
            }
        }
        await api.dispose();
        expect(errors).toEqual([]);
    });
});
