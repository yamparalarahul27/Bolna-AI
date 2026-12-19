const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ reducedMotion: "no-preference" });
    page.setDefaultTimeout(12000);
    await page.goto(
      process.argv.includes("--hosted")
        ? "https://bolna-crm.vercel.app"
        : "http://127.0.0.1:3000",
    );
    await page.getByText("Recent leads").waitFor();
    assert.equal(
      await page.locator('nav svg[viewBox="0 0 256 256"]').count(),
      5,
    );
    const go = async (name) => {
      await page
        .getByRole("navigation")
        .getByText(name, { exact: true })
        .click();
      await page
        .getByRole("heading", { level: 1, name, exact: true })
        .waitFor();
      return page
        .locator("main")
        .evaluate((el) => getComputedStyle(el).animationName);
    };
    for (const name of [
      "Leads",
      "Follow-ups",
      "Site visits",
      "Calls",
      "Overview",
    ]) {
      assert.equal(await go(name), "crm-enter");
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await go("Leads"), "none");
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    console.log(
      "Phosphor navigation, five page transitions and reduced motion passed",
    );
  } finally {
    await browser.close();
  }
})();
