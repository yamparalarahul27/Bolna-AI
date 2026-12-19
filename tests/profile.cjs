const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(8000);
    await p.goto("http://127.0.0.1:3000");
    await p.getByText("Priya Sharma").first().click();
    const main = p.getByRole("main");
    await main
      .locator("p")
      .filter({ hasText: /could give Priya/ })
      .waitFor();
    await main.getByRole("button", { name: /no-answer|no answer/i }).click();
    assert.equal(await main.getByText("Not captured").count(), 4);
    await main.getByText("Bolna customer data").click();
    const data = JSON.parse(await main.locator("pre").innerText());
    assert.match(data.user_data.previous_interest, /home office/);
    assert.equal(data.user_data.project_name, "Mantri Energia");
    await main.getByText("Back to Overview").click();
    await p.getByRole("button", { name: "Add lead", exact: true }).click();
    await p.locator("input[name=phone]").fill("0000000037");
    await p
      .getByRole("dialog")
      .getByRole("button", { name: "Add lead" })
      .click();
    await p.getByText("No calls yet").waitFor();
    console.log(
      "Call isolation, context, back navigation, phone-only add passed",
    );
  } finally {
    await b.close();
  }
})();
