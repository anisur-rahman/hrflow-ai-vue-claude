import { test, expect } from "@playwright/test";
import path from "node:path";

// HR Docs Q&A against the real database and Ollama embeddings.
// Run with: npm run db:up && npm run rag:ingest && E2E_RAG=1 npm run test:e2e
// The answer comes from the mock provider (it quotes the best passage), so it is predictable.
test.skip(process.env.E2E_RAG !== "1", "Set E2E_RAG=1 to run the HR Docs tests (needs the database and Ollama).");

test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /HR Docs/ }).click();
    await expect(page.locator(".document-list li").first()).toBeVisible();
});

test("lists the six sample documents", async ({ page }) => {
    await expect(page.locator(".document-list li")).toHaveCount(6);
    await expect(page.locator(".document-list")).toContainText("Leave Policy");
});

test("answers from the right section and shows its sources", async ({ page }) => {
    await page.locator("#prompt").fill("How many unused holiday days can I take into next year?");
    await page.getByRole("button", { name: "Generate Response" }).click();

    await expect(page.locator(".source summary").first()).toContainText("Leave Policy › Carrying over annual leave");
    await expect(page.locator(".response-text")).toContainText("carry over up to 5 unused days");
    await expect(page.locator(".source")).toHaveCount(4);

    await page.locator(".source summary").first().click();
    await expect(page.locator(".source-content").first()).toContainText("31 March");
});

test("finds content in an uploaded document, then removes it", async ({ page }) => {
    page.on("dialog", dialog => dialog.accept());

    // Playwright runs from the project root.
    await page.locator('input[type="file"]').setInputFiles(path.resolve("e2e", "fixtures", "dress-code.md"));
    await expect(page.getByText('Added "Dress Code Guidelines"')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(".document-list li")).toHaveCount(7);

    await page.locator("#prompt").fill("What should I wear to the office?");
    await page.getByRole("button", { name: "Generate Response" }).click();
    await expect(page.locator(".source summary").first()).toContainText("Dress Code Guidelines");

    await page.getByRole("button", { name: "Remove Dress Code Guidelines" }).click();
    await expect(page.locator(".document-list li")).toHaveCount(6);
});
