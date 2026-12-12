import { test, expect, expectNoSidewaysScroll } from "./fixtures";

const PORTAL = ["/portal", "/portal/automations", "/portal/conversations", "/portal/health", "/portal/approvals", "/portal/campaigns",
  "/portal/work", "/portal/projects", "/portal/reports", "/portal/billing", "/portal/support", "/portal/documents", "/portal/integrations",
  "/portal/team", "/portal/privacy", "/portal/settings"];

test.describe("client portal (demo workspace)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/portal/demo");
    await expect(page.getByText(/Illustrative data/).first()).toBeVisible();
  });

  test("every portal page loads", async ({ page }) => {
    for (const path of PORTAL) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBeLessThan(400);
      await expect(page.locator("h1").first(), path).toBeVisible();
      await expectNoSidewaysScroll(page);
    }
  });

  test("submitting a work request opens it with the 35% deposit terms", async ({ page }) => {
    await page.goto("/portal/work");
    await page.waitForLoadState("networkidle");
    const title = `E2E work ${Date.now()}`;
    await page.locator('input[name="title"]').fill(title);
    await page.locator('textarea[name="description"]').fill("Cross-browser test work request for the deposit flow.");
    await page.getByRole("button", { name: "Submit request" }).click();
    await expect(page.locator("h1").first()).toHaveText(title);
    await expect(page.getByText("Before work starts").first()).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: /Request submitted/ })).toBeVisible();
  });

  test("raising a support ticket shows it with a confirmation", async ({ page }) => {
    await page.goto("/portal/support");
    await page.waitForLoadState("networkidle");
    const subject = `E2E ticket ${Date.now()}`;
    await page.fill("#subject", subject);
    await page.fill("#body", "Cross-browser test ticket");
    await page.getByRole("button", { name: "Raise ticket" }).click();
    await expect(page.getByText(subject).first()).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: /Ticket raised/ })).toBeVisible();
  });

  test("WhatsApp agent simulator replies", async ({ page }) => {
    await page.goto("/portal/conversations");
    await page.waitForLoadState("networkidle");
    await page.fill("#msg", "I want 10 bags of cement");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText(/bags × Cement/).first()).toBeVisible();
  });
});

test.describe("sign-in help", () => {
  for (const area of ["portal", "ops"] as const) {
    test(`${area}: password can be shown and a reset link requested`, async ({ page }) => {
      await page.goto(`/${area}/login`);
      const pw = page.locator('input[name="password"]');
      await pw.fill("not-a-real-password");
      await page.getByRole("button", { name: "Show password" }).click();
      await expect(pw).toHaveAttribute("type", "text");
      await page.getByRole("button", { name: "Hide password" }).click();
      await expect(pw).toHaveAttribute("type", "password");
      await page.getByRole("link", { name: "Forgot password?" }).click();
      await page.waitForURL(/login\/forgot/);
      await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
      await page.getByLabel("Email").fill(`nobody-${Date.now()}@elans.test`);
      await page.getByRole("button", { name: /reset link/ }).click();
      await expect(page.getByRole("status")).toContainText("If that email belongs to an account");
      await expectNoSidewaysScroll(page);
      await page.goto(`/${area}/reset/not-a-valid-token`);
      await expect(page.getByRole("heading", { name: "Reset link unavailable" })).toBeVisible();
    });
  }
});
