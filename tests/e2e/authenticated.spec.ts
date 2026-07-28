import { expect, test } from "@playwright/test";

const email = process.env.E2E_TEST_EMAIL;
const password = process.env.E2E_TEST_PASSWORD;

test("test learner can sign in and reach the dashboard", async ({
  page,
}, testInfo) => {
  test.setTimeout(60_000);

  test.skip(
    testInfo.project.name !== "chromium-desktop",
    "One authenticated smoke test is enough; public coverage runs in every browser.",
  );
  test.skip(
    !email || !password,
    "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD to run the authenticated smoke test.",
  );

  await page.goto("/login");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Log in" }).click();

  await expect(page).toHaveURL(/\/dashboard(?:\/|$)/, { timeout: 45_000 });
  await expect(page.locator("main#main-content")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
});
