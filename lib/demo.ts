import { exampleContext, previousCalls } from "./examples";
import homes from "./properties.json";
import scripts from "./dialogues.json";
import type { Lead } from "./leads";
const conversations = [
  {
    interest: "A shorter commute to work inside Manyata Tech Park.",
    questions:
      "Do you have three bedroom plans?\nCan I visit tomorrow at eleven?",
    leftOff:
      "Aarav requested 11 am tomorrow. He is waiting for the meeting details.",
    nextAction: "Verify the visit slot and send the meeting point.",
    summary:
      "Aarav works at Manyata and wants a 3 BHK. He asked to visit at 11 am tomorrow.",
  },
  {
    interest: "The 2.5 BHK layout could give Priya a home office.",
    questions:
      "Does it fit a budget of ₹95 lakh?\nIs there a flexible payment plan?",
    leftOff:
      "Priya had to join a meeting. Pricing and payment terms are still open.",
    nextAction:
      "Call at 2:30 pm IST with a verified quote and payment options.",
    summary:
      "Priya is considering a 2.5 BHK for a home office. She requested a callback today.",
  },
  {
    interest: "The children's play area.",
    questions:
      "What outdoor spaces do you have for children?\nCan you send the 3 BHK plan and check east-facing availability?",
    leftOff:
      "Karthik asked for the plan. East-facing inventory still needs verification.",
    nextAction:
      "Check availability with sales and send the layout at 4 pm IST.",
    summary: "Karthik liked the play area and wants to see a 3 BHK layout.",
  },
];
export const ist = (when = Date.now()) =>
  new Date(when + 19800000).toISOString().slice(0, 16);
export const pending = (l: Lead) =>
  l.task.state === "Scheduled" ||
  (l.task.state === "Unscheduled" && !!l.task.action);
export function demo(now = Date.now()): Lead[] {
  const day = (offset: number) => ist(now + offset * 86400000).slice(0, 10);
  const people = [
    [
      "Aarav Mehta",
      "Thanisandra",
      "3 BHK",
      "1.65 Cr",
      "Hot",
      "Visit booked",
      "",
      "",
      "",
    ],
    [
      "Priya Sharma",
      "Thanisandra",
      "2.5 BHK",
      "95 L",
      "Warm",
      "Callback requested",
      "14:30",
      "Call back",
      "Verify the quote and payment options",
    ],
    [
      "Karthik Rao",
      "Thanisandra",
      "3 BHK",
      "1.8 Cr",
      "Hot",
      "Interested",
      "16:00",
      "Send brochure",
      "Check east-facing availability and send the 3 BHK plan",
    ],
    [
      "Sneha Kapoor",
      "HSR Layout",
      "2 BHK",
      "88 L",
      "Cold",
      "Not interested",
      "",
      "",
      "",
    ],
    [
      "Rohan Verma",
      "Sarjapur Road",
      "3 BHK",
      "1.3 Cr",
      "Warm",
      "Busy",
      "17:30",
      "Call back",
      "Reconnect after work",
    ],
    [
      "Ananya Iyer",
      "Whitefield",
      "4 BHK",
      "2.5 Cr",
      "Hot",
      "Visit booked",
      "",
      "",
      "",
    ],
    [
      "Vikram Nair",
      "Electronic City",
      "2 BHK",
      "78 L",
      "Warm",
      "No answer",
      "?",
      "Review retry",
      "Check the last call attempt",
    ],
    [
      "Diya Patel",
      "Bellandur",
      "3 BHK",
      "1.6 Cr",
      "Warm",
      "Information requested",
      "18:00",
      "Send details",
      "Share project approvals",
    ],
    [
      "Ishaan Das",
      "Whitefield",
      "2 BHK",
      "85 L",
      "Cold",
      "Not interested",
      "",
      "",
      "",
    ],
    [
      "Neha Joshi",
      "Sarjapur Road",
      "3 BHK",
      "1.5 Cr",
      "Hot",
      "Callback requested",
      "11:00",
      "Call back",
      "Confirm preferred tower",
    ],
    [
      "Aditya Jain",
      "Bellandur",
      "3 BHK",
      "1.9 Cr",
      "Warm",
      "Interested",
      "10:00",
      "Call back",
      "Review financing options",
    ],
    [
      "Meera Bhat",
      "HSR Layout",
      "2 BHK",
      "97 L",
      "Hot",
      "Visit booked",
      "",
      "",
      "",
    ],
  ];
  const first =
    "Aditi Akhil Tanvi Kavya Farhan Dev Pooja Rishi Simran Naveen Megha Deepak Nikhil Radhika Kiran Lavanya Sanjay Reena".split(
      " ",
    );
  const last =
    "Menon Khanna Shah Kumar Pillai Reddy Bansal Singh Desai Kulkarni Bose Sethi Shetty Roy Gupta Patil Arora Sinha Sen Soni Yadav Chawla Mishra Anand Babu Ghosh Bhatia Naidu".split(
      " ",
    );
  for (const [i, h] of homes.entries()) {
    const name =
      first[i % first.length] +
      " " +
      last[((i % first.length) + Math.floor(i / first.length)) % last.length];
    const [score, outcome, time, action, reason] = [
      ["Hot", "Visit booked", "", "", ""],
      [
        "Warm",
        "Callback requested",
        "15:30",
        "Call back",
        "Check home loan eligibility",
      ],
      ["Unknown", "No answer", "?", "Review retry", "No response"],
      ["Warm", "WhatsApp only", "?", "Send WhatsApp", "Send the floor plan"],
      ["Cold", "Not interested", "", "", ""],
      ["Unknown", "Cancelled", "?", "Review retry", "Cancelled before answer"],
      [
        "Warm",
        "Callback requested",
        "11:30",
        "Call back",
        "Review commute to the office",
      ],
      ["Dead", "Disqualified", "", "", "Budget below range"],
      ["Unknown", "Busy", "?", "Review retry", "Line busy"],
      ["Hot", "Visit booked", "", "", ""],
      ["Dead", "Do not contact", "", "", "Buyer opted out"],
      [
        "Warm",
        "Callback requested",
        "17:00",
        "Call back",
        "Confirm available units",
      ],
      ["Unknown", "No answer", "?", "Review retry", "No response"],
    ][i % 13];
    const ceiling = Math.round(
      h.lakhs *
        (outcome === "Disqualified"
          ? 0.87
          : outcome === "Visit booked"
            ? 1.06
            : 0.9 + ((i * 17) % 26) / 100),
    );
    people.push([
      name,
      h.area,
      h.bhk,
      ceiling >= 100 ? (ceiling / 100).toFixed(2) + " Cr" : ceiling + " L",
      score,
      outcome,
      time,
      action,
      reason,
    ]);
  }
  return people.map(
    (
      [name, location, config, cost, score, outcome, time, action, reason],
      i,
    ) => {
      const phone = "+91000" + String(1233421 + 73 * i);
      const home = homes[i - 12];
      const missed = ["Busy", "Cancelled", "No answer"].includes(outcome);
      const clip = scripts[i];
      const objection =
        i === 1
          ? "Payment schedule"
          : i === 2
            ? "East-facing availability"
            : i === 3
              ? "Over budget"
              : i < 12 || missed || outcome === "Visit booked"
                ? ""
                : reason;

      const updated = new Date(
        now -
          ([2, 8, 16, 26, 43, 64, 120, 240, 320, 450, 600, 725][i] ??
            780 + (i - 12) * 75) *
            60000,
      ).toISOString();
      const visit =
        outcome === "Visit booked" ? day((i % 3) + 1) + " 11:00 IST" : "";
      const due =
        time && time !== "?"
          ? day(i >= 12 ? 1 + (i % 5) : i === 9 ? -1 : i === 10 ? 1 : 0) +
            "T" +
            time
          : "";
      const amount = parseFloat(cost) * (cost.includes("Cr") ? 100 : 1);
      const context = exampleContext(
        i,
        home,
        amount,
        location,
        outcome,
        updated,
      );
      const conversation = conversations[i];
      if (conversation) {
        context["Must have"] = [
          "Short commute",
          "Home office",
          "Children’s play area",
        ][i];
        context["Next question"] = [
          "Do you have the meeting point?",
          "Would you like to review the quote now?",
          "Did the layout meet your needs?",
        ][i];
        if (i === 0) context["Commute to"] = "Manyata Tech Park";
      }
      if (context["Down payment status"])
        context["Existing sale needed"] =
          context["Down payment status"] === "Awaiting sale" ? "Yes" : "No";
      return {
        context,
        note:
          conversation?.nextAction ||
          (action
            ? [action, reason].filter(Boolean).join(" · ")
            : visit
              ? "Confirm visit details"
              : undefined),
        id: phone,
        persona: {
          occupation: [
            "Architect",
            "Product manager",
            "Teacher",
            "Business owner",
            "Engineer",
            "Consultant",
            "Designer",
            "Accountant",
            undefined,
            "Doctor",
            "Freelancer",
          ][i % 11],
          age: i % 7 === 6 ? undefined : 26 + ((i * 11) % 38),
          gender:
            i % 13 === 12
              ? undefined
              : (i < 12
                    ? "MFMFMFMFMFMF"[i]
                    : "FMFFMMFMFMFMMFMFMF"[(i - 12) % 18]) === "F"
                ? ("Female" as const)
                : ("Male" as const),
          voice:
            i % 5 === 1
              ? ("Female" as const)
              : i % 5 === 3
                ? ("Male" as const)
                : undefined,
        },
        phone,
        name,
        sqft: home?.sqft,
        language: missed ? "" : i % 3 === 0 && i > 2 ? "Hinglish" : "English",
        fit: clip
          ? undefined
          : amount >= (home?.lakhs ?? (config === "2 BHK" ? 115 : 158))
            ? "Aligned"
            : "Below range",
        location,
        config,
        budget: "₹" + cost,
        score,
        outcome,
        updated,
        visit,
        timeline:
          missed || outcome === "Do not contact"
            ? ""
            : i % 2
              ? "6 months"
              : "3 months",
        objection,
        task: { due, action, reason, state: due ? "Scheduled" : "Unscheduled" },
        calls: [
          {
            id: "demo" + i,
            agent: "Ananya",
            outcome: missed ? undefined : outcome,
            status:
              outcome === "Cancelled"
                ? "canceled"
                : outcome === "Busy"
                  ? "busy"
                  : outcome === "No answer"
                    ? "no-answer"
                    : "completed",
            summary:
              conversation?.summary ||
              reason ||
              (visit
                ? "Confirmed a visit for a " + config + " in " + location + "."
                : "No further contact requested."),
            interest: conversation?.interest,
            questions: conversation?.questions,
            nextAction: conversation?.nextAction || action || undefined,
            leftOff:
              conversation?.leftOff ||
              (!missed ? reason || undefined : undefined),
            recording: clip ? "/audio/" + i + ".mp3?energia" : undefined,
            transcript: clip
              ? clip
                  .map((text, j) => (j % 2 ? name : "Ananya") + ": " + text)
                  .join("\n")
              : "",
            duration: clip
              ? [27, 30, 27][i]
              : missed
                ? 0
                : 26 + ((i * 41) % 142),
            at: updated,
          },
          ...previousCalls(i, updated),
        ],
      };
    },
  );
}

export function loadDemo(): Lead[] {
  const saved: Lead[] | null = JSON.parse(
    localStorage.getItem("bolna-demo") || "null",
  );
  if (!saved) return demo();
  const seeds = demo();
  const byId = new Map(seeds.map((l) => [l.id, l]));
  const result = saved.map((l) => {
    const source = byId.get(l.id);
    byId.delete(l.id);
    if (
      source?.calls[0]?.recording &&
      l.calls[0]?.id === source.calls[0].id &&
      l.calls[0].recording !== source.calls[0].recording
    ) {
      return { ...source, persona: l.persona ?? source.persona, task: l.task };
    }
    if (
      !source ||
      l.context ||
      !l.calls.some((c) => c.id === source.calls[0].id)
    )
      return l;
    return {
      ...source,
      name: l.name,
      persona: l.persona ?? source.persona,
      task: l.task,
    };
  });
  return [...result, ...byId.values()];
}
