const { chromium } = require("playwright");
const assert = require("node:assert/strict");
process.loadEnvFile(".env.local");
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      timezoneId: "America/Los_Angeles",
    });
    page.setDefaultTimeout(10000);
    const base = "http://127.0.0.1:3000";
    const button = (name) => page.getByRole("button", { name, exact: true });
    const calls = () =>
      page.getByRole("navigation").getByText("Calls", { exact: true }).click();
    await page.goto(base);
    await calls();
    await page.getByText("13.0%").waitFor();
    await button("Recordings").click();
    assert.equal(await button("Listen").count(), 3);
    await button("Listen").first().click();
    await page.locator("audio").evaluate(async (a) => {
      await a.play();
      a.pause();
    });
    await page.getByText("Transcript", { exact: true }).waitFor();
    assert.equal(await page.getByRole("dialog").count(), 0);
    await page.getByText("Bolna customer data").click();
    await page.getByText("Demo preview").waitFor();
    await button("Schedule").click();
    await button("Follow-up date").click();
    await button("Today").click();
    await page.getByRole("combobox", { name: "Minute" }).click();
    await page.getByRole("option", { name: "45" }).click();
    const date = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
    assert.equal(
      await page.locator("input[name=due]").inputValue(),
      date + "T10:45",
    );
    await button("Follow-up date").click();
    await button("Clear date").click();
    assert.equal(await page.locator("input[name=due]").inputValue(), "");
    await button("Back to Calls").click();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("combobox", { name: "Workspace" }).click();
    await page.getByRole("option", { name: "Sandbox" }).click();
    await page.getByLabel("Access code").fill(process.env.SANDBOX_CRM_SECRET);
    await button("Sign in").click();
    await page.getByLabel("Sign out").waitFor();
    await calls();
    const id = "qa-live-" + Date.now();
    const number = "+910000000073";
    const post = async (path, data) => {
      const res = await page.request.post(
        base + "/api/" + path + "?workspace=sandbox",
        {
          data,
          headers: { "X-Webhook-Secret": process.env.SANDBOX_WEBHOOK_SECRET },
        },
      );
      assert.equal(res.status(), 200);
      return res.json();
    };
    const send = (status, extra = {}) =>
      post("webhooks/bolna", {
        id,
        status,
        user_number: number,
        agent_id: id,
        context_details: { recipient_data: { name: "QA Activity" } },
        ...extra,
      });
    await page.getByLabel("Search calls").fill(id);
    await send("ringing");
    await page.getByText("ringing", { exact: true }).waitFor();
    assert.equal(
      (await post("persona", { recipient_phone_number: number })).user_data
        .name,
      "QA Activity",
    );
    await send("in-progress");
    await page.getByText("in progress", { exact: true }).waitFor();
    await send("completed", {
      extracted_data: {
        Call_Outcome: "Site_Visit_Booked",
        Interest_Trigger: "Workplace proximity",
        Buyer_Questions: "Is there a gym?",
        Conversation_Left_Off: "Awaiting the visit details.",
      },
      conversation_duration: 45,
    });
    await send("completed", {
      recording_url: "https://example.com/audio.mp3",
      transcript: "QA test",
    });
    await page.getByText("100.0%").waitFor();
    await button("Listen").click();
    await page.getByText("Transcript", { exact: true }).click();
    await page.getByText("QA test").waitFor();
    await page.getByText("Workplace proximity", { exact: true }).waitFor();
    assert.equal(await page.getByRole("dialog").count(), 0);
    await page.getByText("Bolna customer data").click();
    await page.getByText(/Last lookup/).waitFor();
    console.log(
      "Verified demo playback, IST scheduling across time zones, live activity, conversion, context lookup and late recording.",
    );
  } finally {
    await browser.close();
  }
})();
