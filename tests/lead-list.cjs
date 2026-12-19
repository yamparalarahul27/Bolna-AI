const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ reducedMotion: "reduce" });
    p.setDefaultTimeout(6000);
    await p.goto("http://127.0.0.1:3000");
    await p.getByText("Priya Sharma").first().click();
    const rail = p.getByRole("complementary", { name: "Lead list" });
    const search = rail.getByRole("searchbox");
    const title = p.getByRole("heading", { level: 1 });
    for (const width of [1440, 1180, 960, 390]) {
      await p.setViewportSize({ width, height: 820 });
      await search.fill("Aarav Mehta");
      await rail
        .getByRole("button", { name: /Aarav Mehta/ })
        .first()
        .click();
      await title.filter({ hasText: "Aarav Mehta" }).waitFor();
      assert.equal(await search.inputValue(), "Aarav Mehta");
      await search.fill("Priya Sharma");
      await rail
        .getByRole("button", { name: /Priya Sharma/ })
        .first()
        .click();
      await title.filter({ hasText: "Priya Sharma" }).waitFor();
      assert.equal(await rail.locator("[aria-current=true]").count(), 1);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        String(width),
      );
      const box = await rail.boundingBox(),
        head = await title.boundingBox();
      assert.ok(
        width < 768
          ? box.y + box.height <= head.y
          : box.x + box.width <= head.x,
      );
    }
    await p.getByText("Back to Overview").click();
    await p.getByText("Recent leads").first().waitFor();
    console.log("Profile switching, search and layout passed");
  } finally {
    await browser.close();
  }
})();
