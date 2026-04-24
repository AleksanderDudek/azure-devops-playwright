import { test, expect } from "@playwright/test";

test.describe("Calculator page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/calculator");
  });

  test("renders calculator with display and buttons", async ({ page }) => {
    await expect(page.getByTestId("calculator-page")).toBeVisible();
    await expect(page.getByTestId("calculator")).toBeVisible();
    await expect(page.getByTestId("calculator-display")).toBeVisible();
    await expect(page.getByTestId("calculator-display")).toHaveText("0");
  });

  test("adds two numbers correctly", async ({ page }) => {
    await page.getByTestId("btn-5").click();
    await page.getByTestId("btn-add").click();
    await page.getByTestId("btn-3").click();
    await page.getByTestId("btn-equals").click();
    await expect(page.getByTestId("calculator-display")).toHaveText("8");
  });

  test("subtracts two numbers correctly", async ({ page }) => {
    await page.getByTestId("btn-9").click();
    await page.getByTestId("btn-subtract").click();
    await page.getByTestId("btn-4").click();
    await page.getByTestId("btn-equals").click();
    await expect(page.getByTestId("calculator-display")).toHaveText("5");
  });

  test("multiplies two numbers correctly", async ({ page }) => {
    await page.getByTestId("btn-6").click();
    await page.getByTestId("btn-multiply").click();
    await page.getByTestId("btn-7").click();
    await page.getByTestId("btn-equals").click();
    await expect(page.getByTestId("calculator-display")).toHaveText("42");
  });

  test("divides two numbers correctly", async ({ page }) => {
    await page.getByTestId("btn-8").click();
    await page.getByTestId("btn-divide").click();
    await page.getByTestId("btn-2").click();
    await page.getByTestId("btn-equals").click();
    await expect(page.getByTestId("calculator-display")).toHaveText("4");
  });

  test("clears display with AC button", async ({ page }) => {
    await page.getByTestId("btn-5").click();
    await page.getByTestId("btn-add").click();
    await page.getByTestId("btn-3").click();
    await page.getByTestId("btn-clear").click();
    await expect(page.getByTestId("calculator-display")).toHaveText("0");
  });

  test("handles decimal input", async ({ page }) => {
    await page.getByTestId("btn-1").click();
    await page.getByTestId("btn-decimal").click();
    await page.getByTestId("btn-5").click();
    await expect(page.getByTestId("calculator-display")).toHaveText("1.5");
  });

  test("adds decimals correctly", async ({ page }) => {
    await page.getByTestId("btn-1").click();
    await page.getByTestId("btn-decimal").click();
    await page.getByTestId("btn-5").click();
    await page.getByTestId("btn-add").click();
    await page.getByTestId("btn-1").click();
    await page.getByTestId("btn-decimal").click();
    await page.getByTestId("btn-5").click();
    await page.getByTestId("btn-equals").click();
    await expect(page.getByTestId("calculator-display")).toHaveText("3");
  });

  test("shows expression while entering second operand", async ({ page }) => {
    await page.getByTestId("btn-5").click();
    await page.getByTestId("btn-add").click();
    await expect(page.getByTestId("calculator-expression")).toBeVisible();
    await expect(page.getByTestId("calculator-expression")).toContainText("5");
  });

  test("appends history entry after calculation", async ({ page }) => {
    await page.getByTestId("btn-2").click();
    await page.getByTestId("btn-add").click();
    await page.getByTestId("btn-3").click();
    await page.getByTestId("btn-equals").click();
    const history = page.getByTestId("calculator-history");
    await expect(history).toBeVisible();
    await expect(page.getByTestId("history-entry-0")).toContainText("= 5");
  });

  test("percentage button converts to decimal", async ({ page }) => {
    await page.getByTestId("btn-5").click();
    await page.getByTestId("btn-0").click();
    await page.getByTestId("btn-percent").click();
    await expect(page.getByTestId("calculator-display")).toHaveText("0.5");
  });

  test("toggle sign button negates the number", async ({ page }) => {
    await page.getByTestId("btn-7").click();
    await page.getByTestId("btn-sign").click();
    await expect(page.getByTestId("calculator-display")).toHaveText("-7");
  });

  test("chained calculations work correctly", async ({ page }) => {
    await page.getByTestId("btn-5").click();
    await page.getByTestId("btn-add").click();
    await page.getByTestId("btn-3").click();
    await page.getByTestId("btn-multiply").click();
    await page.getByTestId("btn-2").click();
    await page.getByTestId("btn-equals").click();
    await expect(page.getByTestId("calculator-display")).toHaveText("16");
  });
});
