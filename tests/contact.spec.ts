import { test, expect } from "@playwright/test";

test.describe("Contact form", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/contact");
  });

  test("renders contact form with all fields", async ({ page }) => {
    await expect(page.getByTestId("contact-page")).toBeVisible();
    await expect(page.getByTestId("contact-form")).toBeVisible();
    await expect(page.getByTestId("input-name")).toBeVisible();
    await expect(page.getByTestId("input-email")).toBeVisible();
    await expect(page.getByTestId("input-subject")).toBeVisible();
    await expect(page.getByTestId("input-message")).toBeVisible();
    await expect(page.getByTestId("submit-btn")).toBeVisible();
  });

  test("shows validation errors on empty submit", async ({ page }) => {
    await page.getByTestId("submit-btn").click();
    await expect(page.getByTestId("error-name")).toBeVisible();
    await expect(page.getByTestId("error-email")).toBeVisible();
    await expect(page.getByTestId("error-subject")).toBeVisible();
    await expect(page.getByTestId("error-message")).toBeVisible();
  });

  test("shows name validation error for single character", async ({ page }) => {
    await page.getByTestId("input-name").fill("A");
    await page.getByTestId("submit-btn").click();
    await expect(page.getByTestId("error-name")).toHaveText(
      "Name must be at least 2 characters"
    );
  });

  test("shows email validation error for invalid format", async ({ page }) => {
    await page.getByTestId("input-name").fill("John Doe");
    await page.getByTestId("input-email").fill("not-an-email");
    await page.getByTestId("submit-btn").click();
    await expect(page.getByTestId("error-email")).toHaveText(
      "Please enter a valid email"
    );
  });

  test("clears field error when user starts typing", async ({ page }) => {
    await page.getByTestId("submit-btn").click();
    await expect(page.getByTestId("error-name")).toBeVisible();
    await page.getByTestId("input-name").fill("John");
    await expect(page.getByTestId("error-name")).not.toBeVisible();
  });

  test("submits form successfully with valid data", async ({ page }) => {
    await page.getByTestId("input-name").fill("John Doe");
    await page.getByTestId("input-email").fill("john@example.com");
    await page.getByTestId("input-subject").selectOption("Bug Report");
    await page.getByTestId("input-message").fill(
      "This is a detailed bug report with enough text."
    );
    await page.getByTestId("submit-btn").click();

    await expect(page.getByTestId("contact-success")).toBeVisible({
      timeout: 5000,
    });
    await expect(page.getByTestId("contact-success")).toContainText("John Doe");
    await expect(page.getByTestId("contact-success")).toContainText("john@example.com");
  });

  test("shows send another button after successful submit", async ({ page }) => {
    await page.getByTestId("input-name").fill("Jane Smith");
    await page.getByTestId("input-email").fill("jane@example.com");
    await page.getByTestId("input-subject").selectOption("General Enquiry");
    await page.getByTestId("input-message").fill("Hello there, I have a question.");
    await page.getByTestId("submit-btn").click();

    await expect(page.getByTestId("send-another-btn")).toBeVisible({ timeout: 5000 });
    await page.getByTestId("send-another-btn").click();
    await expect(page.getByTestId("contact-form")).toBeVisible();
  });

  test("shows loading state during submission", async ({ page }) => {
    await page.getByTestId("input-name").fill("John Doe");
    await page.getByTestId("input-email").fill("john@example.com");
    await page.getByTestId("input-subject").selectOption("Feature Request");
    await page.getByTestId("input-message").fill("Please add dark mode support.");

    await page.getByTestId("submit-btn").click();
    await expect(page.getByTestId("submit-btn")).toHaveText("Sending...");
    await expect(page.getByTestId("submit-btn")).toBeDisabled();
  });

  test("character counter updates as user types", async ({ page }) => {
    const message = page.getByTestId("input-message");
    await message.fill("Hello");
    await expect(page.locator("text=5 characters")).toBeVisible();
  });

  test("subject dropdown contains expected options", async ({ page }) => {
    const subject = page.getByTestId("input-subject");
    await expect(subject.locator("option[value='General Enquiry']")).toHaveText(
      "General Enquiry"
    );
    await expect(subject.locator("option[value='Bug Report']")).toHaveText("Bug Report");
    await expect(subject.locator("option[value='Feature Request']")).toHaveText(
      "Feature Request"
    );
    await expect(subject.locator("option[value='Partnership']")).toHaveText("Partnership");
  });
});
