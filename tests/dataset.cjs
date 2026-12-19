const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(
      process.argv.includes("--hosted")
        ? "https://bolna-crm.vercel.app"
        : "http://127.0.0.1:3000",
    );
    await p.getByText("Recent leads").waitFor();
    await p.getByRole("navigation").getByText("Leads", { exact: true }).click();
    await p.getByText("CSV (500)").waitFor();
    for (const name of [
      "Property",
      "Buying needs",
      "Sales activity",
      "Financing",
    ]) {
      await p.getByRole("combobox", { name: "Column group" }).click();
      await p.getByRole("option", { name: name, exact: true }).click();
      assert.ok((await p.locator("th").count()) >= 9);
    }
    await p.getByLabel("Search leads").fill("Pre-approved");
    const n = Number((await p.getByText(/^CSV/).innerText()).match(/\d+/)[0]);
    assert.ok(n > 0 && n < 500);
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      p.getByText(/^CSV/).click(),
    ]);
    const text = require("node:fs").readFileSync(await file.path(), "utf8");
    assert.equal(text.split("Pre-approved").length - 1, n);
    await p.locator("tbody button").first().click();
    await p.locator("summary").filter({ hasText: "Financing" }).click();
    await p.getByRole("dialog").getByText("Pre-approved").first().waitFor();
    await p.keyboard.press("Escape");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.getByRole("combobox", { name: "Column group" }).click();
    await p.getByRole("option", { name: "Property", exact: true }).click();
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    console.log(
      "500 leads, four views, filtered CSV",
      n,
      "rows, drawer and mobile passed",
    );
  } finally {
    await b.close();
  }
})();
