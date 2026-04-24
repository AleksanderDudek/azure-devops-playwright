import { test, expect } from "@playwright/test";

test.describe("About page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/about");
  });

  test("renders about page with title", async ({ page }) => {
    await expect(page.getByTestId("about-page")).toBeVisible();
    await expect(page.getByTestId("about-title")).toHaveText("About This Project");
  });

  test("displays all key feature cards", async ({ page }) => {
    await expect(page.getByTestId("feature-custom-ado-reporter")).toBeVisible();
    await expect(page.getByTestId("feature-video-on-failure")).toBeVisible();
    await expect(page.getByTestId("feature-github-actions-ci")).toBeVisible();
    await expect(page.getByTestId("feature-test-suite-tracking")).toBeVisible();
  });

  test("displays tech stack items", async ({ page }) => {
    const stack = page.getByTestId("about-stack");
    await expect(stack).toBeVisible();
    await expect(page.getByTestId("stack-next-js-14")).toBeVisible();
    await expect(page.getByTestId("stack-playwright")).toBeVisible();
    await expect(page.getByTestId("stack-azure-devops")).toBeVisible();
  });

  test("shows architecture steps in order", async ({ page }) => {
    const arch = page.getByTestId("about-architecture");
    await expect(arch).toBeVisible();
    await expect(page.getByTestId("step-1")).toBeVisible();
    await expect(page.getByTestId("step-7")).toBeVisible();
  });
});
