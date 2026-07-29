import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

function isKnownExternalNoise(message: string): boolean {
  return (
    (/cookie .*__cf_bm.*rejected for invalid domain/i.test(message) &&
      /supabase\.co/i.test(message)) ||
    (/navigator\.storage\.persisted/i.test(message) &&
      /vercel\.live/i.test(message))
  );
}

function captureRuntimeErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    const detail = `${message.text()} ${message.location().url}`;
    if (
      message.type() === "error" &&
      !isKnownExternalNoise(detail)
    ) {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => {
    const detail = `${error.message} ${error.stack ?? ""}`;
    if (!isKnownExternalNoise(detail)) errors.push(error.message);
  });
  return errors;
}

test.describe("public experience", () => {
  test("landing is usable, responsive, and WCAG AA clean", async ({ page }) => {
    const runtimeErrors = captureRuntimeErrors(page);
    const response = await page.goto("/", { waitUntil: "domcontentloaded" });

    expect(response?.ok()).toBe(true);
    await expect(page.locator("main#main-content")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('a[href="/signup"]').first()).toBeVisible();

    const viewportContent = await page.evaluate(() => ({
      viewport: window.innerWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(viewportContent.content).toBeLessThanOrEqual(
      viewportContent.viewport + 1,
    );

    const viewportMeta =
      (await page.locator('meta[name="viewport"]').getAttribute("content")) ?? "";
    expect(viewportMeta).not.toMatch(/user-scalable\s*=\s*no/i);
    expect(viewportMeta).not.toMatch(/maximum-scale\s*=\s*1(?:[,\s]|$)/i);

    const csp = response?.headers()["content-security-policy"] ?? "";
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    if (process.env.EXPECT_PRODUCTION_CSP === "1") {
      expect(csp).not.toContain("'unsafe-eval'");
      expect(csp).toContain("upgrade-insecure-requests");
    }

    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const seriousViolations = accessibility.violations.filter(
      (violation) =>
        violation.impact === "critical" || violation.impact === "serious",
    );
    expect(
      seriousViolations,
      seriousViolations
        .map(
          (violation) =>
            `${violation.id}: ${violation.nodes.length} affected node(s)`,
        )
        .join("\n"),
    ).toEqual([]);
    expect(runtimeErrors, runtimeErrors.join("\n")).toEqual([]);
  });

  test("keyboard users can skip directly to the main content", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === "webkit-mobile",
      "iOS Safari uses touch navigation unless Full Keyboard Access is enabled.",
    );
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/#main-content$/);
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.id))
      .toBe("main-content");
  });

  test("mobile primary actions meet the minimum touch target", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "webkit-mobile",
      "Touch-target geometry is checked on the mobile profile.",
    );
    await page.goto("/", { waitUntil: "domcontentloaded" });

    for (const action of [
      page.getByRole("button", { name: "Sign up" }),
      page.getByRole("button", { name: "Start practising" }),
    ]) {
      const box = await action.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }
  });
});
