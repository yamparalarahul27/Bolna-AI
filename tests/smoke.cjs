const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const sample = require("./lean.json");
process.loadEnvFile(".env.local");
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const base = process.argv.includes("--hosted")
      ? "https://bolna-crm.vercel.app"
      : "http://127.0.0.1:3000";
    const errors = [];
    page.on("response", async (r) => {
      if (r.url().includes("/api/crm") && r.request().method() === "POST")
        console.log(
          "post",
          r.status(),
          r.status() === 409 ? await r.text() : "",
        );
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(15000);
    const button = (name) => page.getByRole("button", { name, exact: true });
    const schedule = async (date, hour, minute) => {
      await button("Follow-up date").click();
      if (date)
        await page.locator('td[data-day="' + date + '"] button').click();
      else await button("Today").click();
      for (const [name, time] of [
        ["Hour", hour],
        ["Minute", minute],
      ]) {
        await page.getByRole("combobox", { name, exact: true }).click();
        await page.getByRole("option", { name: time, exact: true }).click();
      }
      assert.ok(
        (await page.locator("input[name=due]").inputValue()).endsWith(
          "T" + hour + ":" + minute,
        ),
      );
    };
    await page.goto(base);
    await page.getByText("Recent leads").waitFor();
    await page.getByText("Priya Sharma").first().click();
    await page.locator("audio").evaluate(async (audio) => {
      await audio.play();
      audio.pause();
    });
    await button("Reschedule").click();
    await schedule(null, "18", "35");
    await button("Save follow-up").click();
    await button("Complete").click();
    await page.getByText("Call back · Completed").waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("combobox", { name: "Workspace" }).click();
    await page.getByRole("option", { name: "Sandbox", exact: true }).click();
    await page.getByLabel("Access code").fill(process.env.SANDBOX_CRM_SECRET);
    await button("Sign in").click();
    await page.getByLabel("Sign out").waitFor();
    const send = async (path, data) =>
      page.request.post(base + "/api/webhooks/bolna" + path, {
        headers: { "X-Webhook-Secret": process.env.SANDBOX_WEBHOOK_SECRET },
        data,
      });
    const event = {
      ...sample,
      id: "qa-" + Date.now(),
      user_number: "+910000000002",
      extracted_data: {
        ...sample.extracted_data,
        "Customer Name": "QA Callback",
        Budget: "₹" + String(Date.now()).slice(-5),
      },
    };
    assert.equal((await send("", event)).status(), 401);
    assert.equal((await page.request.get(base + "/api/crm")).status(), 401);
    const path = "?workspace=sandbox";
    const start = Date.now();
    const response = await send(path, event);
    console.log(base, response.status());
    assert.equal((await response.json()).result, "accepted");
    assert.equal((await (await send(path, event)).json()).result, "duplicate");
    await page
      .getByText(event.extracted_data.Budget, { exact: true })
      .first()
      .waitFor();
    console.log("Webhook to row (ms)", Date.now() - start);
    await page.getByText("QA Callback").first().click();
    await button("Edit persona").click();
    await page.getByLabel("Age", { exact: true }).fill("41");
    await page.getByRole("combobox", { name: "Gender" }).click();
    await page.getByRole("option", { name: "Female", exact: true }).click();
    await page.getByLabel("Occupation", { exact: true }).fill("Architect");
    await button("Save persona").click();
    await button("Edit persona").waitFor();
    const lookup = (path) =>
      page.request.post(base + "/api/persona" + path, {
        headers: { "X-Webhook-Secret": process.env.SANDBOX_WEBHOOK_SECRET },
        data: { recipient_phone_number: event.user_number },
      });
    assert.equal((await lookup("")).status(), 401);
    const lookupData = await (await lookup(path)).json();
    assert.equal(lookupData.user_data.age, "41");
    assert.equal(lookupData.user_data.gender, "Female");
    assert.equal(lookupData.user_data.occupation, undefined);
    await button("Reschedule").click();
    await schedule("2026-12-22", "14", "30");
    await button("Save follow-up").click();
    await button("Reschedule").waitFor();
    await button("Cancel task").click();
    await page.getByText("Call back · Cancelled").waitFor();
    await page.keyboard.press("Escape");
    await page.reload();
    await page.getByRole("navigation").getByText("Follow-ups").click();
    await button("Cancelled").click();
    await page.getByText("QA Callback").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "Verified live refresh, replay, QA isolation, rescheduling and cancellation after reload.",
    );
  } finally {
    await browser.close();
  }
})();
