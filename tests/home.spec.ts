import { test, expect } from "@playwright/test";

test.describe("Home page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("displays hero section with correct heading", async ({ page }) => {
    const hero = page.getByTestId("hero-section");
    await expect(hero).toBeVisible();
    await expect(page.getByTestId("hero-title")).toHaveText(
      "Azure DevOps Playwright Showcase"
    );
    await expect(page.getByTestId("hero-subtitle")).toBeVisible();
  });

  test("shows CTA buttons that navigate correctly", async ({ page }) => {
    await page.getByTestId("cta-try-calculator").click();
    await expect(page).toHaveURL("/calculator");

    await page.goto("/");
    await page.getByTestId("cta-contact").click();
    await expect(page).toHaveURL("/contact");
  });

  test("shows feature cards for all sections", async ({ page }) => {
    await expect(page.getByTestId("feature-calculator")).toBeVisible();
    await expect(page.getByTestId("feature-contact")).toBeVisible();
    await expect(page.getByTestId("feature-about")).toBeVisible();
  });

  test("feature cards navigate to correct pages", async ({ page }) => {
    await page.getByTestId("feature-calculator").click();
    await expect(page).toHaveURL("/calculator");

    await page.goto("/");
    await page.getByTestId("feature-contact").click();
    await expect(page).toHaveURL("/contact");

    await page.goto("/");
    await page.getByTestId("feature-about").click();
    await expect(page).toHaveURL("/about");
  });

  test("displays project stats section", async ({ page }) => {
    const stats = page.getByTestId("stats-section");
    await expect(stats).toBeVisible();
    await expect(page.getByTestId("stat-pages")).toContainText("4");
    await expect(page.getByTestId("stat-tests")).toContainText("15");
    await expect(page.getByTestId("stat-integrations")).toContainText("1");
  });

  test("navigation links are visible and functional", async ({ page }) => {
    const nav = page.getByTestId("navigation");
    await expect(nav).toBeVisible();
    await expect(page.getByTestId("nav-logo")).toBeVisible();
    await expect(page.getByTestId("nav-home")).toBeVisible();
    await expect(page.getByTestId("nav-calculator")).toBeVisible();
    await expect(page.getByTestId("nav-contact")).toBeVisible();
    await expect(page.getByTestId("nav-about")).toBeVisible();
  });

  test("page has correct title", async ({ page }) => {
    await expect(page).toHaveTitle(/Azure DevOps Playwright/);
  });
});
