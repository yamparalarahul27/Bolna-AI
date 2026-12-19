import { z } from "zod";
const payload = z.object({
  telephony_data: z.object({ recording_url: z.string().nullish() }).nullish(),
  id: z.string().trim().min(1).max(150),
  status: z.string(),
  user_number: z.string().nullish(),
  context_details: z
    .object({
      recipient_data: z.object({ name: z.string().nullish() }).nullish(),
    })
    .nullish(),
  extracted_data: z.record(z.string(), z.unknown()).nullish(),
  summary: z.string().nullish(),
  transcript: z.string().nullish(),
  created_at: z.string().nullish(),
  conversation_duration: z.coerce.number().nullish(),
});
export const task = z.object({
  state: z.enum(["Scheduled", "Completed", "Cancelled", "Unscheduled"]),
  due: z.string(),
  reason: z.string().max(500),
  action: z.string().max(100),
});
export type Task = z.infer<typeof task>;
export type Call = {
  id: string;
  at: string;
  status: string;
  summary: string;
  transcript: string;
  duration: number;
  recording?: string;
};
export type Lead = {
  id: string;
  name: string;
  phone: string;
  fit?: string;
  language?: string;
  note?: string;
  budget: string;
  config: string;
  location: string;
  timeline: string;
  objection: string;
  visit: string;
  score: string;
  outcome: string;
  task: Task;
  calls: Call[];
  updated: string;
};
const tidy = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
export function validDate(d: string) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(d)) return false;
  const v = new Date(d + "Z");
  return Number.isFinite(+v) && v.toISOString().slice(0, 16) === d;
}
export const emptyTask: Task = {
  state: "Unscheduled",
  due: "",
  action: "",
  reason: "",
};
export function ingest(rows: Lead[], body: unknown) {
  const result = payload.safeParse(body);
  if (!result.success) return "invalid";
  const e = result.data;
  const status = e.status.toLowerCase().replace(/_/g, "-");
  if (
    ![
      "completed",
      "busy",
      "no-answer",
      "canceled",
      "cancelled",
      "failed",
      "error",
      "balance-low",
      "stopped",
    ].includes(status)
  )
    return "ignored";
  if (rows.some((l) => l.calls.some((c) => c.id === e.id))) return "duplicate";
  const fields = new Map<string, string>();
  function flatten(obj: Record<string, unknown>) {
    for (const [key, v] of Object.entries(obj)) {
      if (v == null) continue;
      if (typeof v === "object" && !("objective" in v || "subjective" in v)) {
        flatten(v as Record<string, unknown>);
        continue;
      }
      const x =
        typeof v === "object"
          ? ("objective" in v && v.objective) ||
            ("subjective" in v && v.subjective) ||
            ""
          : v;
      const value = String(x).trim();
      if (
        !/^(unknown|null|none|n\/a|not (mentioned|provided|specified)|-)$/i.test(
          value,
        )
      )
        fields.set(tidy(key), value);
    }
  }
  flatten(e.extracted_data ?? {});
  const f = (key: string) => fields.get(tidy(key)) || "";
  const phone = (e.user_number || "").replace(/[^+0-9]/g, "");
  const id = phone.length >= 7 ? phone : "call-" + e.id;
  const old = rows.find((l) => l.id === id);
  const now = new Date().toISOString();
  const call = {
    id: e.id,
    status,
    at:
      e.created_at && Number.isFinite(Date.parse(e.created_at))
        ? new Date(e.created_at).toISOString()
        : now,
    summary: e.summary || f("Call Summary"),
    transcript: e.transcript || "",
    recording: e.telephony_data?.recording_url?.startsWith("https://")
      ? e.telephony_data.recording_url
      : undefined,
    duration: e.conversation_duration || 0,
  };
  const calls = [call, ...(old?.calls || [])].sort((a, b) =>
    b.at.localeCompare(a.at),
  );
  const kind = tidy(f("Call Outcome"));
  const outcomes: Record<string, string> = {
    sitevisitbooked: "Visit booked",
    callbackrequested: "Callback requested",
    whatsapponly: "WhatsApp only",
    disqualified: "Disqualified",
    notinterested: "Not interested",
    dndoptout: "Do not contact",
  };
  const slot = f("Final_Slot_Or_Callback");
  const booked = kind === "sitevisitbooked" || kind === "visitbooked";
  const whatsapp = kind === "whatsapponly";
  const outcome =
    status === "completed"
      ? outcomes[kind] || f("Call Outcome") || "Connected"
      : status.replaceAll("-", " ").replace(/^./, (x) => x.toUpperCase());
  const optOut =
    old?.outcome === "Do not contact" ||
    ["donotcontact", "dndoptout", "dnd", "optout"].includes(
      tidy(f("Call Outcome")),
    );
  if (old && calls[0] !== call && !optOut) {
    old.calls = calls;
    return "history";
  }
  const closed =
    optOut || kind === "disqualified" || tidy(outcome) === "notinterested";
  const due =
    kind === "callbackrequested" && slot
      ? slot.replace(/ IST$/i, "").replace(" ", "T")
      : f("Follow-up Date") + "T" + f("Follow-up Time");
  const requested =
    whatsapp ||
    /^(yes|true)$/i.test(f("Follow-up Required")) ||
    tidy(outcome).includes("callback") ||
    validDate(due);
  const retry = status !== "completed";
  let next = old?.task || emptyTask;
  if (closed) next = { ...emptyTask, state: "Cancelled" };
  else if (booked) next = { ...emptyTask, state: "Completed" };
  else if (requested || (retry && next.state !== "Scheduled")) {
    next = {
      action: whatsapp
        ? "Send WhatsApp"
        : f("Next Action") || (retry ? "Review retry" : "Call back"),
      reason:
        f("Follow-up Reason") ||
        [!validDate(due) ? slot : "", f("Next_Action_For_Human_Rep")]
          .filter(Boolean)
          .join(" · ") ||
        (retry
          ? outcome
          : [f("Follow-up Date"), f("Follow-up Time")]
              .filter(Boolean)
              .join(" ")),
      due: validDate(due) ? due : "",
      state: validDate(due) ? "Scheduled" : "Unscheduled",
    };
  } else if (!retry && /^no$/i.test(f("Follow-up Required")))
    next = { ...emptyTask, state: "Completed" };
  const lead: Lead = {
    id,
    phone,
    name:
      f("Customer Name") ||
      e.context_details?.recipient_data?.name ||
      old?.name ||
      phone ||
      "Web caller",
    fit: f("Budget_Fit").replaceAll("_", " ") || old?.fit,
    language: f("Preferred_Language") || old?.language,
    note: f("Next_Action_For_Human_Rep"),
    budget: f("Budget") || old?.budget || "",
    config:
      f("BHK_Preference").replaceAll("_", " ") ||
      f("Configuration") ||
      old?.config ||
      "",
    location: f("Preferred Location") || old?.location || "",
    timeline: f("Timeline") || old?.timeline || "",
    objection:
      f("Primary_Objection") || f("Objection Raised") || old?.objection || "",
    score: f("Lead_Temperature") || f("Lead Score") || old?.score || "Unknown",
    visit:
      closed || tidy(outcome) === "visitcancelled"
        ? ""
        : booked
          ? slot || f("Site Visit Time") || "Time pending"
          : f("Site Visit Time") || old?.visit || "",
    outcome: optOut ? "Do not contact" : outcome,
    task: next,
    calls,
    updated: now,
  };
  if (old) rows.splice(rows.indexOf(old), 1);
  rows.unshift(lead);
  return "accepted";
}
