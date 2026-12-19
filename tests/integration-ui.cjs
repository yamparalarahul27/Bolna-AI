const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1360, height: 860 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(6500);
    page.on("pageerror", (e) => console.log(e.message));
    let agent = null,
      authenticated = false,
      calls = 0;
    const buyer = {
      id: "+12025550155",
      name: "Test Buyer",
      phone: "+12025550155",
      score: "Unknown",
      outcome: "New lead",
      budget: "",
      config: "3 BHK",
      location: "",
      objection: "",
      visit: "",
      timeline: "",
      task: { state: "Unscheduled", due: "", reason: "", action: "" },
      updated: new Date().toISOString(),
      calls: [],
    };
    const apiKey = "mock-only-for-ui-test";
    await page.route("**/api/bolna?*", async (route) => {
      const data = route.request().postDataJSON() || {};
      if (!authenticated)
        return route.fulfill({ status: 401, json: { error: "Sign in" } });
      if (data.action === "connect") {
        assert.equal(data.key, apiKey);
        agent = {
          agentId: data.agentId,
          name: "Ananya",
          from: "",
          verified: new Date().toISOString(),
          revision: "rev-1",
        };
      }
      if (data.action === "disconnect") agent = null;
      if (data.action === "call") {
        assert.equal(data.confirmed, true);
        assert.equal(data.revision, "rev-1");
        assert.equal(data.id, buyer.id);
        calls++;
        return route.fulfill({ json: { execution: "fake-execution" } });
      }
      return route.fulfill({ json: { connection: agent } });
    });
    await page.route("**/api/crm?*", async (route) => {
      if (route.request().method() === "POST") {
        authenticated = true;
        return route.fulfill({ json: { ok: true } });
      }
      return route.fulfill({ json: [buyer] });
    });
    const btn = (name) => page.getByRole("button", { name, exact: true });
    await page.goto("http://127.0.0.1:3000");
    await page.getByRole("link", { name: "Integrations" }).click();
    await page.getByLabel("Master access code").fill("test");
    await btn("Sign in").click();
    await page
      .getByLabel("Agent ID", { exact: true })
      .fill("55555555-5555-4555-9555-555555555555");
    await page.getByLabel("API key", { exact: true }).fill(apiKey);
    await page.screenshot({ path: "/tmp/bint.png" });
    await btn("Verify and connect").click();
    await btn("Test connection").click();
    await page.getByText("Connection verified").waitFor();
    assert.ok(!(await page.content()).includes(apiKey));
    assert.ok(
      !(await page.evaluate(
        (key) => JSON.stringify(localStorage).includes(key),
        apiKey,
      )),
    );
    await page.getByText("Back to CRM").click();
    await page.getByText("Test Buyer").first().click();
    await btn("Call with AI").click();
    await btn("Confirm call").waitFor();
    assert.equal(calls, 0);
    await btn("Cancel").click();
    await page.setViewportSize({ width: 375, height: 812 });
    await btn("Call with AI").click();
    await btn("Confirm call").waitFor();
    await page.screenshot({ path: "/tmp/bcallconfirm.png" });
    await btn("Confirm call").click();
    await page.getByText("Call queued with Bolna").waitFor();
    assert.equal(calls, 1);
    await page.getByRole("link", { name: "Integrations" }).click();
    await btn("Disconnect").click();
    await btn("Confirm disconnect").click();
    await btn("Verify and connect").waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    console.log(
      "Integration sign-in, verify, test, cancel, confirm and disconnect passed with mocked routes",
    );
  } finally {
    await browser.close();
  }
})();
