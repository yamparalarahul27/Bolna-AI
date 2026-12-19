import { contextKeys, readiness, type Lead } from "./leads";
type Value = string | number | undefined;
function cell(value: Value) {
  let text = String(value ?? "");
  if (
    typeof value === "string" &&
    !/^\+\d{8,15}$/.test(value) &&
    /^[\s]*[=+@-]/.test(value)
  )
    text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
export function csv(rows: Record<string, Value>[]) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  return (
    [
      keys.map(cell).join(","),
      ...rows.map((row) => keys.map((k) => cell(row[k])).join(",")),
    ].join("\r\n") + "\r\n"
  );
}
export function leadRows(leads: Lead[]) {
  return leads.map((l) => {
    const c = l.calls[0];
    return {
      "Lead ID": l.id,
      Name: l.name,
      Phone: l.phone,
      Age: l.persona?.age,
      Gender: l.persona?.gender,
      Occupation: l.persona?.occupation,
      "Agent voice": l.persona?.voice,
      Language: l.language,
      Location: l.location,
      BHK: l.config,
      "Area sqft": l.sqft,
      Budget: l.budget,
      "Budget fit": l.fit,
      Timeline: l.timeline,
      ...Object.fromEntries(contextKeys.map((key) => [key, l.context?.[key]])),
      Temperature: l.score,
      "Intent points": readiness(l).points,
      "Intent evidence": readiness(l)
        .signals.map(([label, n]) => label + " +" + n)
        .join(" | "),
      Outcome: l.outcome,
      Objection: l.objection,
      "Visit IST": l.visit,
      "Rep note": l.note,
      "Follow-up state": l.task.action ? l.task.state : "",
      "Follow-up IST": l.task.due,
      Action: l.task.action,
      Reason: l.task.reason,
      Calls: l.calls.length,
      "Connected calls": l.calls.filter((x) => x.status === "completed").length,
      "Total seconds": l.calls.reduce((n, x) => n + x.duration, 0),
      "Last call ID": c?.id,
      "Last call UTC": c?.at,
      "Last status": c?.status,
      "Last duration seconds": c?.duration,
      Summary: c?.summary,
      Recording: c?.recording,
      Transcript: c?.transcript,
      "Updated UTC": l.updated,
    };
  });
}
export function callRows(leads: Lead[]) {
  return leads.flatMap((l) =>
    l.calls.map((c, i) => ({
      "Lead ID": l.id,
      "Call ID": c.id,
      Attempt: l.calls.length - i,
      "Started UTC": c.at,
      Status: c.status,
      Seconds: c.duration,
      Summary: c.summary,
      "Interest trigger": c.interest,
      "Buyer questions": c.questions,
      "Left off": c.leftOff,
      "Next action": c.nextAction,
      Recording: c.recording,
      Transcript: c.transcript,
    })),
  );
}
