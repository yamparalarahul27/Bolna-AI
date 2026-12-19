import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { demo } from "../lib/demo";
import { csv, leadRows, callRows } from "../lib/export";
import { callContext, contextKeys } from "../lib/leads";
const leads = demo(Date.parse("2026-12-19T12:00:00+05:30"));
const buyers = leadRows(leads);
const calls = callRows(leads);
assert.equal(leads.length, 500);
assert.equal(new Set(leads.map((l) => l.id)).size, 500);
assert.equal(new Set(calls.map((c) => c["Call ID"])).size, calls.length);
assert.equal(
  new Set(leads.map((l) => l.context?.["Source row"]).filter(Boolean)).size,
  488,
);
for (const k of contextKeys)
  assert.ok(
    leads.some((l) => l.context?.[k]),
    k,
  );
for (const l of leads) {
  const c = l.context!;
  if (c["Own funds lakh"])
    assert.ok(
      Math.abs(
        Number(c["Own funds lakh"]) +
          Number(c["Loan needed lakh"]) -
          Number(c["Budget ceiling lakh"]),
      ) < 0.01,
    );
  if (
    [
      "Do not contact",
      "WhatsApp only",
      "Disqualified",
      "Not interested",
    ].includes(l.outcome)
  )
    assert.equal(callContext(l), null);
  assert.ok(l.calls.every((a, i) => !i || a.at < l.calls[i - 1].at));
}
assert.ok(csv([{ text: "=1+1" }]).includes("'=1+1"));
for (const [name, rows] of [
  ["leads", buyers],
  ["calls", calls],
] as const) {
  const content = csv(rows);
  writeFileSync(
    "data/" + name + ".csv",
    "\uFEFF" + content.replaceAll("\r\n", "\n"),
  );
  console.log(name, rows.length, Object.keys(rows[0]).length);
}
