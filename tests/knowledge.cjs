const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ reducedMotion: "reduce" });
    p.setDefaultTimeout(5000);
    p.on("pageerror", (e) => console.log(e.message.slice(0, 110)));
    const q = "Is there EV charging?";
    const lead = {
      id: "test",
      config: "",
      budget: "",
      location: "",
      timeline: "",
      objection: "",
      visit: "",
      name: "Test buyer",
      phone: "+12025550130",
      task: { state: "Unscheduled", due: "", reason: "", action: "" },
      updated: new Date().toISOString(),
      calls: [
        {
          id: "one",
          at: new Date().toISOString(),
          status: "completed",
          unanswered: q,
          duration: 30,
          summary: "",
          transcript: "",
        },
      ],
      score: "Unknown",
      outcome: "Connected",
    };
    await p.addInitScript(() => localStorage.setItem("bolna-mode", "Master"));
    await p.route("**/api/crm?*", (route) => route.fulfill({ json: [lead] }));
    let answers = [];
    await p.route("**/api/knowledge?*", (route) => {
      if (route.request().method() === "POST") {
        const body = route.request().postDataJSON();
        answers = body.answer ? [{ ...body, updated: "1" }] : [];
      }
      return route.fulfill({ json: answers });
    });
    await p.goto("http://127.0.0.1:3000");
    await p.getByText("Test buyer").first().click();
    const btn = (name) => p.getByRole("button", { name, exact: true });
    await btn("Answer").click();
    await p.getByLabel("Verified answer").fill("Check with reception.");
    await btn("Publish answer").click();
    await p.getByText("Published for future CRM calls").waitFor();
    await btn("Q&A").click();
    await p.getByText("Check with reception.").waitFor();
    for (const width of [1440, 1180, 1000, 890, 390]) {
      await p.setViewportSize({ width, height: 810 });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        String(width),
      );
    }
    await btn("Edit").click();
    await btn("Withdraw answer").click();
    await btn("Answer").waitFor();
    console.log(
      "Q&A profile, publishing, withdrawal and responsive layout passed",
    );
  } finally {
    await browser.close();
  }
})();
