# Bengaluru CRM sample

[Leads](leads.csv) contains 500 fictional buyers and 75 columns. [Calls](calls.csv) contains 1,250 synthetic attempts with per-call interest, questions, stopping point and next action where captured. Join on Lead ID. Import Phone and Lead ID as text to preserve the plus sign. These are test numbers. Do not upload them to an outbound calling campaign.

The files use a fixed reference time of 19 December 2026 at noon IST. The CRM generates dates relative to the first demo session. Use Leads → CSV for the current filtered records. Changing the column group changes the screen, and CSV retains all 75 fields.

| Group | Meaning |
| --- | --- |
| Buyer | Fictional contacts, age, gender, occupation, voice preference and language. Voice preference is independent of gender. |
| Buying needs | Purpose, decision participants, location alternatives, minimum floor area, commute limits, parking and must-have features. |
| Financing | Simulated funding method, readiness, cost concerns and amounts in INR lakh. Own funds plus loan needed equals the budget ceiling when known. These values are examples, not verified loan approvals. |
| Sales activity | Acquisition, assignment, communication preferences, visit planning and suggested questions. A channel preference does not establish consent. |
| Property | Source row includes the header as row 1. Area sqft, BHK, Location and the Property fields describe a historical comparable for 488 buyers. Listing INR per sqft is rounded. Historical availability is the original dataset label. |
| Scores | Temperature is the simulated agent label. Intent evidence lists the signals used to calculate points. Neither score predicts conversion probability. |
| Follow-up | Date and time in IST. Review unscheduled retries manually. Empty dates do not authorize a call. |
| Calls | Attempt starts at 1 per lead. Call timestamps are UTC and durations are seconds. The leads file summarizes the latest call and includes aggregates. Recording paths resolve against the CRM site. Only three scripted calls have audio and transcripts. |

Source properties come from [Bengaluru House Price Data](https://www.kaggle.com/datasets/amitabhajoy/bengaluru-house-price-data). The 12 scripted examples have no source row. Budget, preferences, contact history, rep assignments and outcomes are generated for QA. Blank values mean unknown or inapplicable. Do not treat sample frequencies as real conversion rates or historical prices as current quotes.

Run `npm run dataset` from the repository root to regenerate both files and validate IDs, chronology, funding totals, source coverage and contact restrictions. To rebuild the property selection with the original Kaggle ZIP, run `python3 scripts/homes.py /path/to/archive.zip` first. This preserves the 108 original property matches.
