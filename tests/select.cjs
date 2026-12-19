const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 375, height: 812 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(4500);
    await p.goto("http://127.0.0.1:3000");
    const combo = (name) => p.getByRole("combobox", { name, exact: true });
    const option = (name) => p.getByRole("option", { name, exact: true });
    const focus = async (name) =>
      p.waitForFunction(
        (label) =>
          document.activeElement?.getAttribute("role") === "option" &&
          document.activeElement.textContent === label,
        name,
      );
    await combo("Workspace").press("Enter");
    await focus("Demo");
    await p.keyboard.press("Escape");
    await p.getByRole("button", { name: "Add lead" }).click();
    await p.locator('[name="name"]').fill("Menu QA");
    await p.locator('[name="phone"]').fill("+910000000028");
    await combo("Gender").press("Enter");
    await focus("Unknown");
    await p.keyboard.press("ArrowDown");
    await focus("Male");
    await p.keyboard.press("Enter");
    await combo("Agent voice").click();
    await option("Female").click();
    await p
      .getByRole("dialog")
      .getByRole("button", { name: "Add lead" })
      .click();
    await p.getByRole("button", { name: "Edit persona" }).click();
    assert.equal(await combo("Gender").innerText(), "Male");
    assert.equal(await combo("Agent voice").innerText(), "Female");
    for (const [key, label] of [
      ["Gender", "Unknown"],
      ["Agent voice", "Any"],
    ]) {
      await combo(key).click();
      await option(label).click();
    }
    await p.getByRole("button", { name: "Save persona" }).click();
    await p.getByRole("button", { name: "Edit persona" }).waitFor();
    assert.deepEqual(
      await p.evaluate(
        () =>
          JSON.parse(localStorage.getItem("bolna-demo")).find(
            (x) => x.name === "Menu QA",
          ).persona,
      ),
      {},
    );
    console.log(
      "Keyboard, mobile dialog, saved and cleared persona selects passed",
    );
  } finally {
    await browser.close();
  }
})();
