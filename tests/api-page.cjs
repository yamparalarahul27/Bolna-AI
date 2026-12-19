const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fields = require("../lib/extractions.json");
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      permissions: ["clipboard-read", "clipboard-write"],
      viewport: { width: 1440, height: 980 },
      reducedMotion: "reduce",
    });
    const base = process.argv.includes("--hosted")
      ? "https://bolna-crm.vercel.app"
      : "http://127.0.0.1:3000";
    page.setDefaultTimeout(12000);
    await page.goto(base);
    await page.getByRole("link", { name: "API", exact: true }).click();
    await page.getByRole("heading", { name: "Agent API" }).waitFor();
    const icon = await page
      .locator('link[rel="icon"][type="image/svg+xml"]')
      .first()
      .getAttribute("href");
    assert.equal(
      (await page.request.get(new URL(icon, base).href)).status(),
      200,
    );
    const copy = async (name) => {
      await page.getByRole("button", { name, exact: true }).click();
      await page
        .getByRole("button", { name, exact: true })
        .getByText("Copied")
        .waitFor();
      return page.evaluate(() => navigator.clipboard.readText());
    };
    const setup = await copy("Copy setup");
    assert.ok(!setup.includes("?workspace=sandbox"));
    assert.equal(fields.length, 13);
    for (const f of fields) assert.ok(setup.includes(f.name));
    assert.ok(setup.includes("X-Webhook-Secret"));
    assert.ok(setup.includes("Mantri Energia") && setup.includes("2.5BHK"));
    if (!process.argv.includes("--hosted"))
      await page.screenshot({ path: "/tmp/bapi.png" });
    await page.getByRole("link", { name: "Sandbox", exact: true }).click();
    await page.getByText(/private Sandbox secret/).waitFor();
    assert.equal(
      await copy("Copy URL"),
      "https://bolna-crm.vercel.app/api/webhooks/bolna?workspace=sandbox",
    );
    await page.setViewportSize({ width: 375, height: 812 });
    const fits = () =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert.ok(await fits());
    await page.getByText("Back to CRM").click();
    await page.getByText("Recent leads").waitFor();
    assert.ok(await fits());
    console.log(
      "API links, schema, clipboard, mobile layout and favicon passed",
    );
  } finally {
    await browser.close();
  }
})();
