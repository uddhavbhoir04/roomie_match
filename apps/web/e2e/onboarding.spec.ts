import { expect, test } from "@playwright/test";

import { collectConsoleErrors, cont, isoInDays, PASSWORD, pick, registerViaUi, snap } from "./helpers";

test.describe("Onboarding → profile → edit → logout", () => {
  test("full journey against the real API", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectConsoleErrors(page);
    const { email } = await registerViaUi(page, { fullName: "Meera Nair" });

    // Step 1 — validation blocks Continue
    await expect(page.getByText("Step 1 of 7")).toBeVisible();
    await snap(page, "step1", test.info().project.name);
    await cont(page);
    await expect(page.getByText("Enter your age")).toBeVisible();
    await expect(page.getByText("Tell us what you do")).toBeVisible();
    await expect(page).toHaveURL(/step=1/);

    await page.getByLabel("Age").fill("27");
    await page.getByLabel("Occupation").fill("Content strategist");
    await page.getByLabel(/Company or college/).fill("Example Media");
    await pick(page, "Gender", "Woman");
    await page.getByLabel(/Short bio/).fill("Cat person, weekend host, tidy kitchen.");
    await pick(page, "Your food preference", "Vegetarian");
    await cont(page);

    // Step 2
    await expect(page.getByText("Step 2 of 7")).toBeVisible();
    await snap(page, "step2", test.info().project.name);
    await expect(page.getByLabel("City")).toHaveValue("mumbai");
    await page.getByRole("combobox", { name: "Preferred neighbourhoods" }).click();
    await page.getByPlaceholder("Search neighbourhoods…").fill("ban");
    await page.getByRole("option", { name: "Bandra", exact: true }).click();
    await page.getByPlaceholder("Search neighbourhoods…").fill("khar");
    await page.getByRole("option", { name: "Khar", exact: true }).click();
    await page.keyboard.press("Escape");
    await page.getByLabel("Minimum").fill("25000");
    await page.getByLabel("Maximum").fill("20000");
    await page.getByLabel("Expected move-in date").fill(isoInDays(30));
    await pick(page, "What are you looking for?", "I have a room");
    await cont(page);
    await expect(page.getByText("Maximum must be at least the minimum")).toBeVisible();
    await page.getByLabel("Maximum").fill("30000");
    await cont(page);

    // Step 3
    await expect(page.getByText("Step 3 of 7")).toBeVisible();
    await snap(page, "step3", test.info().project.name);
    await page.getByLabel("What time do you usually sleep?").selectOption("23:30");
    await page.getByLabel("What time do you wake up?").selectOption("07:30");
    await pick(page, "How do you work?", "Work from home");
    await pick(page, "What kind of home do you prefer?", "Moderately active");
    await cont(page);

    // Step 4 — then go Back and confirm answers are preserved
    await expect(page.getByText("Step 4 of 7")).toBeVisible();
    await snap(page, "step4", test.info().project.name);
    await pick(page, "How often do you clean?", "Every few days");
    await pick(page, "Do you smoke?", "Never");
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByText("Step 3 of 7")).toBeVisible();
    await expect(page.getByLabel("What time do you usually sleep?")).toHaveValue("23:30");
    await expect(page.getByRole("radio", { name: /Work from home/ })).toBeChecked();
    await cont(page);
    await expect(page.getByText("Step 4 of 7")).toBeVisible();
    await pick(page, "How often do you clean?", "Every few days");
    await pick(page, "Do you smoke?", "Never");
    await pick(page, "Do you drink?", "Socially");
    await pick(page, "How often do you invite guests over?", "Occasionally");
    await pick(page, "How often do you party at home?", "Rarely");
    await cont(page);

    // Step 5 — creates the lifestyle profile on the server
    await expect(page.getByText("Step 5 of 7")).toBeVisible();
    await snap(page, "step5", test.info().project.name);
    await pick(page, "How do you feel about pets?", "I have pets");
    await page.getByRole("group", { name: "Hobbies" }).getByText("Cooking", { exact: true }).click();
    await page.getByLabel("Add your own hobby").fill("Pottery");
    await page.getByRole("button", { name: "Add" }).click();
    await pick(page, "How much privacy do you like at home?", "Balanced");
    await cont(page);

    // Step 6 — 3 suggestions preselected; make smoking non-negotiable
    await expect(page.getByText("Step 6 of 7")).toBeVisible();
    await snap(page, "step6", test.info().project.name);
    await expect(page.getByText("3 selected")).toBeVisible();
    await page.getByRole("switch", { name: "Smoking: non-negotiable" }).click();
    await page.getByRole("switch", { name: "Pets: matters to me" }).click();
    await cont(page);

    // Step 7 — review + 100%
    await expect(page.getByText("Step 7 of 7")).toBeVisible();
    await snap(page, "step7", test.info().project.name);
    await expect(page.getByText("Your profile is complete")).toBeVisible();
    await expect(page.getByText("Content strategist")).toBeVisible();
    await expect(page.getByText("Bandra, Khar")).toBeVisible();
    await expect(page.getByText("Cooking, Pottery")).toBeVisible();
    await expect(page.getByText("Non-negotiable").first()).toBeVisible();
    await page.getByRole("button", { name: "Finish profile" }).click();

    // A complete profile lands on discovery (Phase 3B); then the profile dashboard
    await expect(page).toHaveURL(/\/discover$/);
    await page.goto("/profile");
    await expect(page.getByRole("heading", { name: /Meera Nair/ })).toBeVisible();
    await expect(page.getByText("Content strategist · Example Media")).toBeVisible();
    await expect(page.getByText(/Mumbai · Bandra, Khar/)).toBeVisible();
    await expect(page.getByText("₹25,000 – ₹30,000 / month")).toBeVisible();
    await expect(page.getByRole("img", { name: "100% profile complete" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Start discovering/ })).toBeVisible();
    await snap(page, "profile", test.info().project.name);

    // Edit profile
    await page.getByRole("link", { name: "Edit profile" }).first().click();
    await expect(page).toHaveURL(/\/profile\/edit$/);
    await snap(page, "edit-profile", test.info().project.name);
    const about = page.getByRole("region", { name: "About you" });
    await about.getByLabel("Occupation").fill("Head of content");
    await expect(about.getByText("You have unsaved changes")).toBeVisible();
    await about.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Profile updated")).toBeVisible();
    const nameSection = page.getByRole("region", { name: "Your name" });
    await nameSection.getByLabel("Full name").fill("Meera N");
    await nameSection.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Name updated")).toBeVisible();
    await expect(page.getByRole("button", { name: "Account menu" })).toContainText("Meera N");

    // Edit lifestyle + preferences
    await page.goto("/profile/lifestyle");
    await snap(page, "edit-lifestyle", test.info().project.name);
    const routine = page.getByRole("region", { name: "Sleep & routine" });
    await routine.getByLabel("What time do you usually sleep?").selectOption("22:30");
    await routine.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Routine updated")).toBeVisible();
    const prefs = page.getByRole("region", { name: "What matters in a roommate" });
    await prefs.getByRole("switch", { name: "Parties: matters to me" }).click();
    await prefs.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Preferences saved")).toBeVisible();

    await page.goto("/profile");
    await expect(page.getByText("Head of content · Example Media")).toBeVisible();
    await expect(page.getByText("10:30 PM")).toBeVisible();
    await expect(page.getByRole("region", { name: "What matters in a roommate" }).getByText("Parties", { exact: true })).toBeVisible();

    // Logout → protected route redirects → login lands on profile (complete)
    await page.getByRole("button", { name: "Log out" }).last().click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/profile");
    await expect(page).toHaveURL(/\/login\?next=%2Fprofile/);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByRole("heading", { name: /Meera N/ })).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("onboarding draft survives a page reload mid-questionnaire", async ({ page }) => {
    await registerViaUi(page);
    await page.getByLabel("Age").fill("30");
    await page.getByLabel("Occupation").fill("Analyst");
    await pick(page, "Gender", "Man");
    await pick(page, "Your food preference", "Jain");
    await cont(page);
    await expect(page.getByText("Step 2 of 7")).toBeVisible();
    await page.reload();
    await expect(page.getByText("Step 2 of 7")).toBeVisible();
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByLabel("Occupation")).toHaveValue("Analyst");
    await expect(page.getByRole("radio", { name: "Jain" })).toBeChecked();
  });
});
