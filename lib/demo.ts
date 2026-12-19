import type { Lead } from "./leads";
export const ist = (when = Date.now()) =>
  new Date(when + 19800000).toISOString().slice(0, 16);
export const pending = (l: Lead) =>
  l.task.state === "Scheduled" ||
  (l.task.state === "Unscheduled" && !!l.task.action);
export function demo(): Lead[] {
  const day = (offset: number) =>
    ist(Date.now() + offset * 86400000).slice(0, 10);
  const people = [
    [
      "Aarav Mehta",
      "Sarjapur Road",
      "3 BHK",
      "1.45 Cr",
      "Hot",
      "Visit booked",
      "",
      "",
      "",
    ],
    [
      "Priya Sharma",
      "Whitefield",
      "2 BHK",
      "95 L",
      "Warm",
      "Callback requested",
      "14:30",
      "Call back",
      "Discuss flexible payment plans",
    ],
    [
      "Karthik Rao",
      "Bellandur",
      "3 BHK",
      "1.8 Cr",
      "Hot",
      "Interested",
      "16:00",
      "Send brochure",
      "Share the east-facing floor plans",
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
  return people.map(
    (
      [name, location, config, cost, score, outcome, time, action, reason],
      i,
    ) => {
      const phone = "+91000000" + String(3421 + 73 * i);
      const updated = new Date(
        Date.now() -
          [2, 8, 16, 26, 43, 64, 120, 450, 1500, 3100, 4500, 7200][i] * 60000,
      ).toISOString();
      const visit =
        outcome === "Visit booked" ? day((i % 3) + 1) + " 11:00 IST" : "";
      const due =
        time && time !== "?"
          ? day(i === 9 ? -1 : i === 10 ? 1 : 0) + "T" + time
          : "";
      return {
        id: phone,
        phone,
        name,
        location,
        config,
        budget: "₹" + cost,
        score,
        outcome,
        updated,
        visit,
        timeline: i % 2 ? "6 months" : "3 months",
        objection: i === 1 ? "Payment schedule" : i === 3 ? "Over budget" : "",
        task: { due, action, reason, state: due ? "Scheduled" : "Unscheduled" },
        calls: [
          {
            id: "demo" + i,
            status:
              outcome === "Busy"
                ? "busy"
                : outcome === "No answer"
                  ? "no-answer"
                  : "completed",
            summary:
              reason ||
              (visit
                ? "Confirmed a visit for a " + config + " in " + location + "."
                : "No further contact requested."),
            transcript: "",
            duration: time === "?" || outcome === "Busy" ? 0 : 86 + i * 4,
            at: updated,
          },
        ],
      };
    },
  );
}
