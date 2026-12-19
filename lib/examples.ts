import type { BuyerContext, Call } from "./leads";
import type homes from "./properties.json";

export function exampleContext(
  i: number,
  home: (typeof homes)[number] | undefined,
  amount: number,
  location: string,
  outcome: string,
  updated: string,
): BuyerContext {
  let seed = (i + 73) * 7919;
  const pick = (...values: string[]) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return values[Math.floor((seed / 4294967296) * values.length)];
  };
  const funded = pick("Loan", "Loan", "Loan", "Self-funded") === "Self-funded";
  const funds = funded
    ? amount
    : Math.round(amount * Number(pick("0.2", "0.25", "0.3", "0.4")) * 100) /
      100;
  const blocked = ["Not interested", "Disqualified", "Do not contact"].includes(
    outcome,
  );
  const missed = ["No answer", "Busy", "Cancelled"].includes(outcome);
  const source = pick(
    "Referral",
    "Google Search",
    "Housing portal",
    "Walk-in",
    "Instagram",
    "Builder website",
    "Property expo",
  );
  const other = pick(
    "Whitefield",
    "Hebbal",
    "Sarjapur Road",
    "Bellandur",
    "Hoodi",
    "HSR Layout",
  );
  const data: BuyerContext = {
    "Lead source": source,
    Campaign:
      source === "Referral"
        ? "Buyer referral"
        : source === "Walk-in"
          ? "Site desk"
          : location + " · " + source,
    "Assigned rep": pick(
      "Avni Shah",
      "Ravi Kumar",
      "Nisha Das",
      "Manoj Rao",
      "Sara Roy",
    ),
    "Enquiry date": new Date(
      Date.parse(updated) + 19800000 - (4 + (i % 24)) * 86400000,
    )
      .toISOString()
      .slice(0, 10),
    "Budget ceiling lakh": String(Number(amount.toFixed(2))),
    "Listing source": home ? "Kaggle Bengaluru 2019" : "Scripted example",
    "Source row": home ? String(home.row) : undefined,
    "Area basis": home?.basis,
    Bathrooms: home?.bath,
    Balconies: home?.balcony,
    "Historical availability": home?.availability,
    "Listing price lakh": home ? String(home.lakhs) : undefined,
    "Listing INR per sqft": home
      ? String(Math.round((home.lakhs * 100000) / home.sqft))
      : undefined,
    "Purchase purpose": pick(
      "Self-use",
      "Investment",
      "Upgrade",
      "Relocation",
      "Self-use",
    ),
    "Move preference": pick(
      "Ready to move",
      "Within a year",
      "Open to construction",
      "Flexible",
    ),
    "Alternate area": other === location ? "Electronic City" : other,
    "Minimum area sqft": String(
      home
        ? Math.floor(home.sqft / 100) * 100
        : [1500, 950, 1550, 1000, 1250, 2000, 900, 1400, 850, 1450, 1350, 950][
            i
          ],
    ),
    "Preferred channel": blocked
      ? "None"
      : outcome === "WhatsApp only"
        ? "WhatsApp"
        : missed
          ? undefined
          : outcome === "Callback requested"
            ? "Phone"
            : pick("Phone", "Phone", "Phone", "Email"),
  };
  if (missed || outcome === "Do not contact") return data;
  return {
    ...data,
    "Current home": pick("Renting", "Owned", "Company housing", "Renting"),
    "Buying with": pick("Independent", "Co-buyer", "Undecided"),
    Facing: i === 2 ? "East" : pick("East", "North", "West", "No preference"),
    "Floor preference": pick("Low", "Middle", "High", "No preference"),
    "Parking spaces": pick("0", "1", "1", "2"),
    "Must have": pick(
      "Balcony",
      "Power backup",
      "Elevator",
      "Metro access",
      "EV charging",
      "Home office",
      "Step-free access",
    ),
    "Commute to":
      i === 2
        ? "Bellandur"
        : pick(
            "Manyata Tech Park",
            "Outer Ring Road",
            "ITPL",
            "Ecospace",
            "MG Road",
          ),
    "Max commute min": pick("20", "30", "45", "60"),
    "Funding method": funded ? "Self-funded" : "Home loan",
    "Loan status": funded
      ? "Not needed"
      : pick(
          "Pre-approved",
          "Application pending",
          "Exploring options",
          "Documents ready",
        ),
    "Down payment status": pick("Ready", "In progress", "Awaiting sale"),
    "Payment preference": pick(
      "Construction linked",
      "Flexible instalments",
      "Upfront",
    ),
    "Cost concern":
      i === 1
        ? "Payment schedule"
        : pick(
            "Registration fees",
            "Maintenance",
            "Parking charges",
            "Interiors",
            "All-in price",
          ),
    "Own funds lakh": String(Number(funds.toFixed(2))),
    "Loan needed lakh": String(Number((amount - funds).toFixed(2))),
    "Best call time":
      blocked || outcome === "WhatsApp only"
        ? undefined
        : outcome === "Callback requested"
          ? "Confirmed slot"
          : pick(
              "10:00 to 12:00 IST",
              "14:00 to 16:00 IST",
              "18:00 to 20:00 IST",
            ),
    "Material requested": blocked
      ? undefined
      : i === 2
        ? "East-facing plans"
        : pick(
            "Price sheet",
            "Brochure",
            "Floor plans",
            "Location map",
            "Approval documents",
          ),
    "Site visit preference": blocked
      ? undefined
      : outcome === "Visit booked"
        ? "Confirmed slot"
        : pick("Weekend", "Weekday", "Virtual tour", "Flexible"),
    "Shortlisted homes": String(1 + ((i * 7) % 5)),
    "Next question": blocked
      ? undefined
      : outcome === "Visit booked"
        ? "Who will attend the visit?"
        : i === 1
          ? "Which payment schedule works best?"
          : funded
            ? "When would you like to move?"
            : "Do you need help comparing loan options?",
  };
}
export function previousCalls(i: number, updated: string): Call[] {
  return Array.from({ length: i % 4 }, (_, n) => {
    const answered = (i + n) % 3 === 0;
    return {
      id: "demo" + i + "-prior-" + n,
      agent: "Ananya",
      outcome: answered ? "Callback requested" : undefined,
      at: new Date(Date.parse(updated) - (n + 1) * 86400000).toISOString(),
      status: answered ? "completed" : n % 2 ? "busy" : "no-answer",
      duration: answered ? 35 + (i % 42) : 0,
      summary: answered
        ? "Buyer asked for a later call to discuss the enquiry."
        : n % 2
          ? "Line busy."
          : "No answer.",
      transcript: "",
    };
  });
}
