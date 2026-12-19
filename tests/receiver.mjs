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
