import { test } from "node:test";
import assert from "node:assert/strict";
import { ingest } from "../lib/leads.ts";
import sample from "./sample.json" with { type: "json" };
test("nested data and replay", () => {
  const rows = [];
  assert.equal(ingest(rows, sample), "accepted");
  assert.equal(rows[0].task.due, "2026-12-21T18:00");
  assert.equal(rows[0].score, "Warm");
  assert.equal(ingest(rows, sample), "duplicate");
  assert.equal(rows.length, 1);
});
for (const status of ["busy", "no-answer", "canceled", "failed"]) {
  test(status + " queues review without replacing a callback", () => {
    const rows = [],
      event = { id: "attempt", status, user_number: sample.user_number };
    ingest(rows, event);
    assert.equal(rows[0].task.state, "Unscheduled");
    ingest(rows, sample);
    ingest(rows, { ...event, id: "attempt-2" });
    assert.equal(rows[0].task.state, "Scheduled");
    assert.equal(rows.length, 1);
  });
}
test("do not contact persists", () => {
  const rows = [];
  ingest(rows, {
    ...sample,
    id: "stop",
    extracted_data: { call_outcome: "Do not contact" },
  });
  ingest(rows, sample);
  assert.equal(rows[0].task.state, "Cancelled");
});
test("partial and malformed events", () => {
  assert.equal(ingest([], {}), "invalid");
  assert.equal(ingest([], { id: "a", status: "call-disconnected" }), "ignored");
});
test("incomplete dates require manual scheduling", () => {
  const rows = [];
  ingest(rows, {
    ...sample,
    extracted_data: {
      "Follow-up Required": "Yes",
      "Follow-up Date": "2026-02-30",
      "Follow-up Time": "12:00",
    },
  });
  assert.equal(rows[0].task.state, "Unscheduled");
});
test("latest confirmed callback replaces previous time", () => {
  const rows = [];
  ingest(rows, sample);
  ingest(rows, {
    ...sample,
    id: "next",
    extracted_data: {
      "Follow-up Date": "2026-12-22",
      "Follow-up Time": "13:00",
    },
  });
  assert.equal(rows[0].task.due, "2026-12-22T13:00");
  assert.equal(rows[0].calls.length, 2);
});
import lean from "./lean.json" with { type: "json" };
test("seven-field PRD, visit, WhatsApp and opt-out", () => {
  const rows = [];
  ingest(rows, lean);
  const lead = rows[0];
  assert.equal(lead.task.due, "2026-12-21T18:00");
  assert.equal(lead.name, "QA Buyer");
  assert.equal(lead.fit, "Aligned");
  assert.equal(lead.score, "Warm");
  assert.equal(lead.config, "3BHK");
  assert.equal(lead.objection, "Metro access");
  assert.ok(lead.note.startsWith("Share"));
  function update(outcome) {
    const item = structuredClone(lean);
    item.id = outcome;
    item.extracted_data["Lead Qualification & Outcome"].Call_Outcome.objective =
      outcome;
    ingest(rows, item);
  }
  update("Site_Visit_Booked");
  assert.equal(rows[0].visit, "2026-12-21 18:00 IST");
  assert.equal(rows[0].task.state, "Completed");
  update("WhatsApp_Only");
  assert.equal(rows[0].task.action, "Send WhatsApp");
  update("DND_Opt_Out");
  assert.equal(rows[0].task.state, "Cancelled");
  assert.equal(rows[0].outcome, "Do not contact");
});
import { readiness, persona, callContext } from "../lib/leads.ts";
test("persona data survives callbacks, cannot change intent or opt-out", () => {
  const rows = [];
  ingest(rows, lean);
  assert.equal(readiness(rows[0]).points, 55);
  rows[0].persona = {
    age: 59,
    gender: "Male",
    occupation: "Architect",
    voice: "Female",
  };
  ingest(rows, { ...lean, id: "another" });
  assert.equal(rows[0].persona.occupation, "Architect");
  assert.equal(callContext(rows[0]).user_data.voice_preference, "Female");
  assert.equal(readiness(rows[0]).points, 55);
  assert.equal(
    readiness({ ...rows[0], timeline: "3 months", outcome: "Visit booked" })
      .points,
    100,
  );
  for (const outcome of [
    "WhatsApp only",
    "Do not contact",
    "Not interested",
    "Disqualified",
  ])
    assert.equal(callContext({ ...rows[0], outcome }), null);
  assert.equal(persona.safeParse({ age: 121 }).success, false);
  assert.equal(persona.safeParse({}).success, true);
});
test("optional context survives retries and only selected fields reach the agent", () => {
  const rows = [];
  ingest(rows, {
    ...lean,
    extracted_data: {
      ...lean.extracted_data,
      Preferences: {
        Purchase_Purpose: "Upgrade",
        Must_Have: "Power backup",
        Loan_Status: "Pre-approved",
        Own_Funds_Lakh: "28",
      },
    },
  });
  ingest(rows, {
    id: "retry-context",
    user_number: lean.user_number,
    status: "busy",
  });
  const data = callContext(rows[0]).user_data;
  assert.equal(data.purchase_purpose, "Upgrade");
  assert.equal(data.must_have, "Power backup");
  assert.equal(rows[0].context["Loan status"], "Pre-approved");
  assert.ok(!JSON.stringify(data).includes("Pre-approved"));
  assert.equal(data.own_funds_lakh, undefined);
});
