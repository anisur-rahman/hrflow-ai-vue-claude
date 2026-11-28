import { test, expect, type Page } from "@playwright/test";

// These tests run against the mock provider (see playwright.config.ts),
// so answers are predictable and nothing calls a real AI model.

function trackConsoleErrors(page: Page): string[] {
    const errors: string[] = [];
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    page.on("pageerror", error => errors.push(error.message));
    return errors;
}

async function ask(page: Page, text: string) {
    await page.locator("#prompt").fill(text);
    await page.getByRole("button", { name: "Generate Response" }).click();
}

test.beforeEach(async ({ page }) => {
    await page.goto("/");
});

test("shows all features and the mock model", async ({ page }) => {
    const errors = trackConsoleErrors(page);

    await expect(page.locator(".feature-grid button")).toHaveCount(8);
    await expect(page.locator(".provider-badge")).toHaveText("Mock · free");
    await expect(page.locator("#model-select")).toHaveValue("mock");

    expect(errors).toEqual([]);
});

test("chat streams the answer and keeps the conversation", async ({ page }) => {
    const errors = trackConsoleErrors(page);

    await ask(page, "What is annual leave?");

    const reply = page.locator(".message.assistant").first();
    await expect(page.locator(".message.streaming")).toBeVisible();
    await expect(page.getByRole("button", { name: "Stop" })).toBeVisible();

    // The text arrives in pieces: first part of it, then all of it.
    await expect(reply).toContainText("This is a mock");
    await expect(reply).toContainText("free real answers from a local model.");
    await expect(page.locator(".message.streaming")).toHaveCount(0);
    await expect(page.locator("#prompt")).toHaveValue("");

    await ask(page, "And sick leave?");
    await expect(page.locator(".message")).toHaveCount(4);
    await expect(page.locator(".message.assistant").nth(1)).toContainText('mock answer to: "And sick leave?"');

    await page.getByRole("button", { name: "Clear Conversation" }).click();
    await expect(page.locator(".message")).toHaveCount(0);

    expect(errors).toEqual([]);
});

test("Rewrite shows the answer with model and tokens", async ({ page }) => {
    await page.getByRole("button", { name: /Rewrite/ }).click();
    await ask(page, "i am late");

    await expect(page.locator(".response-text")).toContainText("I am late.");
    await expect(page.locator(".response-meta")).toContainText("Model: mock (no Claude call)");
    await expect(page.locator(".response-meta")).toContainText("Tokens: 0");
});

test("Stop keeps the partial answer", async ({ page }) => {
    await page.getByRole("button", { name: /Generate Content/ }).click();
    await ask(page, "Write a welcome message");

    await expect(page.locator(".response-text.streaming")).toContainText("Mock");
    await page.getByRole("button", { name: "Stop" }).click();

    await expect(page.getByText("Stopped by user")).toBeVisible();
    await expect(page.getByRole("button", { name: "Generate Response" })).toBeVisible();

    const partial = await page.locator(".response-text").innerText();
    expect(partial.length).toBeGreaterThan(0);
    expect(partial).not.toContain("professional growth.");

    // No more text arrives after stopping.
    await page.waitForTimeout(1500);
    await expect(page.locator(".response-text")).toHaveText(partial);
    await expect(page.locator(".error-box")).toHaveCount(0);
});

test("switching feature mid-answer cancels it cleanly", async ({ page }) => {
    await page.getByRole("button", { name: /Generate Content/ }).click();
    await ask(page, "Write a welcome message");
    await expect(page.locator(".response-text.streaming")).toContainText("Mock");

    await page.getByRole("button", { name: /Summarize/ }).click();

    await expect(page.locator(".response-card")).toHaveCount(0);
    await expect(page.locator(".error-box")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Generate Response" })).toBeVisible();
});

test("shows the server's validation error", async ({ page }) => {
    await page.getByRole("button", { name: /Article Tags/ }).click();
    await ask(page, "not a url");

    await expect(page.locator(".error-box")).toHaveText("Enter a valid article URL.");
    await expect(page.locator(".response-card")).toHaveCount(0);
});

test("HR Docs explains how to start the database when it is down", async ({ page }) => {
    test.skip(process.env.E2E_RAG === "1", "The database is running in RAG mode.");

    await page.getByRole("button", { name: /HR Docs/ }).click();

    await expect(page.locator(".documents-panel")).toContainText("docker compose up -d");

    await ask(page, "How long is probation?");
    await expect(page.locator(".error-box")).toContainText("The document database is not running");
});

test("fits a phone screen without horizontal scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await expect(page.locator(".feature-grid")).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
});
