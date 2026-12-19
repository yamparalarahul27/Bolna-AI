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
import { callMetrics, activeCall } from "../lib/leads.ts";
test("progress events, out-of-order delivery, late media and historical conversion", () => {
  const rows = [];
  const event = {
    id: "progress",
    agent_id: "Sales",
    user_number: lean.user_number,
  };
  for (const status of [
    "queued",
    "initiated",
    "ringing",
    "in-progress",
    "call-disconnected",
  ]) {
    ingest(rows, { ...event, status });
    assert.equal(rows[0].calls.length, 1);
    assert.equal(rows[0].task.action, "");
    assert.ok(activeCall(rows[0].calls[0]));
  }
  assert.equal(ingest(rows, { ...event, status: "ringing" }), "duplicate");
  const completed = {
    ...event,
    status: "completed",
    extracted_data: { Call_Outcome: "Site_Visit_Booked" },
  };
  ingest(rows, completed);
  assert.equal(
    ingest(rows, {
      ...completed,
      telephony_data: { recording_url: "https://example.com/call.mp3" },
    }),
    "history",
  );
  assert.equal(rows[0].calls[0].recording, "https://example.com/call.mp3");
  assert.equal(rows[0].calls[0].stages.length, 6);
  assert.equal(ingest(rows, { ...event, status: "in-progress" }), "duplicate");
  ingest(rows, { ...event, id: "no", status: "no-answer" });
  ingest(rows, lean);
  assert.deepEqual(callMetrics(rows[0].calls), {
    completed: 2,
    bookings: 1,
    conversion: "50.0%",
  });
  assert.equal(callMetrics([]).conversion, "N/A");
});
import energia from "../lib/energia-example.json" with { type: "json" };
test("Energia context separates buyer needs from verified project facts and carries the last conversation", () => {
  const rows = [];
  ingest(rows, energia);
  const l = rows[0];
  l.location = "Whitefield";
  assert.match(l.calls[0].questions, /metro/);
  assert.match(l.calls[0].nextAction, /commute/);
  ingest(rows, {
    id: "later-missed",
    user_number: energia.user_number,
    status: "no-answer",
  });
  const data = callContext(rows[0]).user_data;
  assert.equal(data.project_name, "Mantri Energia");
  assert.match(data.project_location, /Manyata/);
  assert.match(data.project_plans, /2\.5 BHK/);
  assert.equal(data.preferred_location, "Whitefield");
  assert.match(data.previous_interest, /shorter commute/);
  assert.match(data.previous_stopping_point, /callback/);
  assert.equal(rows[0].calls[0].questions, undefined);
});

test("screening alone is not buyer intent, but a subsequent human reply counts", () => {
  const event = {
    id: "screen",
    created_at: "2026-12-19T08:10:00Z",
    conversation_duration: 36,
    user_number: sample.user_number,
    status: "completed",
    transcript:
      "user: If you record your name and reason for calling I'll see if this person is available.\nassistant: Ananya from Mantri.\nuser: Please stay on the line.",
    extracted_data: { Call_Outcome: "Connected", Lead_Temperature: "Cold" },
  };
  const rows = [];
  ingest(rows, event);
  assert.equal(rows[0].outcome, "Call screened");
  assert.equal(rows[0].score, "Unknown");
  assert.equal(rows[0].task.due, "2026-12-19T14:41");
  assert.equal(rows[0].task.state, "Scheduled");
  assert.equal(callContext(rows[0]).user_data.follow_up_ist, undefined);
  assert.equal(ingest(rows, event), "duplicate");
  const cancelled = structuredClone(rows);
  cancelled[0].task = {
    ...cancelled[0].task,
    state: "Cancelled",
    screeningId: undefined,
  };
  ingest(cancelled, event);
  assert.equal(cancelled[0].task.state, "Cancelled");
  const optedOut = structuredClone(rows);
  optedOut[0].outcome = "Do not contact";
  optedOut[0].task = { state: "Cancelled", action: "", reason: "", due: "" };
  ingest(optedOut, { ...event, id: "blocked" });
  assert.equal(optedOut[0].task.state, "Cancelled");
  const existing = structuredClone(rows);
  existing[0].task = {
    state: "Scheduled",
    action: "Call back",
    reason: "Buyer request",
    due: "2026-12-20T10:00",
  };
  ingest(existing, { ...event, id: "another" });
  assert.equal(existing[0].task.due, "2026-12-20T10:00");
  ingest(rows, {
    ...event,
    created_at: "2026-12-19T09:11:00Z",
    id: "human",
    transcript: event.transcript + "\nuser: Yes, I have a minute.",
  });
  assert.equal(rows[0].outcome, "Connected");
  assert.equal(rows[0].task.state, "Unscheduled");
  const replay = [];
  ingest(replay, { ...event, transcript: "" });
  ingest(replay, event);
  assert.equal(replay[0].calls[0].outcome, "Call screened");
  assert.equal(replay[0].score, "Unknown");
});

test("Tamil preferences select the Tamil agent welcome only for that lead", () => {
  const rows = [];
  ingest(rows, sample);
  assert.equal(
    callContext({ ...rows[0], language: "English" }).agent_data,
    undefined,
  );
  const request = callContext({ ...rows[0], language: "Tamil" });
  assert.equal(request.agent_data.language, "ta");
  assert.equal(request.user_data.preferred_language, "Tamil");
});

test("unanswered questions stay on the source call", () => {
  const rows = [];
  ingest(rows, {
    ...sample,
    extracted_data: {
      "Lead Qualification & Outcome": {
        Unanswered_Questions: { subjective: "Are EV chargers available?" },
      },
    },
  });
  assert.equal(rows[0].calls[0].unanswered, "Are EV chargers available?");
  assert.equal(
    JSON.stringify(callContext(rows[0])).includes("EV chargers"),
    false,
  );
});

test("an unanswered proposed callback does not book a time", () => {
  const rows = [];
  ingest(rows, {
    ...sample,
    transcript: "user: Hmm.\nassistant: May I call you tomorrow at six?",
    extracted_data: {
      Call_Outcome: "Callback_Requested",
      Final_Slot_Or_Callback: "2026-12-20 18:00 IST",
    },
  });
  assert.equal(rows[0].task.state, "Unscheduled");
  assert.equal(rows[0].task.due, "");
  assert.equal(rows[0].outcome, "Connected");
});
