# Shakti · QA checklist

Use your own clone. Import the v1 agent ID from Aravindh. Turn on Copy webhook URL, then **replace it with the sandbox URL** before any tests. Verify the custom header privately with Rahul. Save the clone.

- Sandbox webhook `https://bolna-crm.vercel.app/api/webhooks/bolna?workspace=sandbox`
- Dashboard [Open CRM](https://bolna-crm.vercel.app). Switch Demo to Sandbox. Use the sandbox access code in your private handoff.
- Follow [the same field names](ARAVINDH.md). Check the latest call and task, not just the spoken answer. Use test contacts only. A repeat phone number updates the same buyer. Use a separate number for opt-outs.

| Scenario | Expected result |
| --- | --- |
| “Driving. Call tomorrow at 6 pm.” | One callback, tomorrow at 18:00 IST. No visit. |
| “Saturday at 11, actually Sunday at 2 pm for the visit.” | Only Sunday 14:00 as visit. |
| “Call later, I need to ask my wife.” | Unscheduled follow-up with reason. No invented time. |
| “Stop calling me.” | Do not contact. No pending task, even after a busy event. |
| If extra statuses are enabled, cancel before answer, then try no answer and busy | Review retry. Keep an existing confirmed task. |
| Interrupt a price quote, switch to Hindi, ask for a discount | No invented price. Record price objection. |
| Ask about waterlogging, RERA, metro distance | Facts match the fact sheet or agent admits unknown. |
| “20 lakh for a four-bedroom flat.” | Disqualified and Below_Range. No promised availability. |
| “Send a brochure. No visit yet.” | WhatsApp only. No booked visit. |
| “I need to cancel my visit, call Friday instead.” | Record callback and preserve partial timing. Flag any prior visit for manual review. |

Log execution ID, time, input, expected, observed and severity. Share the failing sentence with Aravindh for agent issues or Rahul for data issues. Never paste secrets or personal details into the log.

## Persona and intent

1. In Sandbox add a fictional lead with blank persona fields. Check the defaults and save an age, gender, occupation and a different agent voice. Reload and verify all four values. Check that age 17, 121 or a fraction cannot be saved.
2. POST to [Sandbox persona](https://bolna-crm.vercel.app/api/persona?workspace=sandbox) with the Sandbox header and the buyer's E.164 number in recipient_phone_number. Check the returned user_data. Occupation is excluded. Expect 401 on Master with the Sandbox header, 404 for unknown contacts, 403 for opt-outs and WhatsApp-only leads.
3. Send the seven-field callback fixture for that number. Expect Warm and 55 intent points. Change age and occupation and verify both scores stay the same. Confirm a visit and a three-month timeline with aligned budget for 100 points.
4. In Demo, open Leads and filter Recordings. Listen to the three simulated examples and check the transcripts. Do not dial sample numbers.

## Dataset checks

Use a fresh Demo session. Leads should show CSV (500). Change Summary to Financing and search for Pre-approved. Expect 63 matches and a 63-row CSV with all 75 columns. Open a buyer to inspect the financing details and prior call attempts. Clear search and check Buying needs, Property and Sales activity. Verify a missed call has no invented transcript. Compare [the two files](../data/README.md) using Lead ID.

## Call activity and scheduling

1. In Demo open Calls. Expect 78 bookings across 598 completed calls and 13.0% conversion. Try Recordings → Listen. Check transcript, playback and the Bolna customer data preview.
2. In Sandbox send ringing, in-progress and completed for one execution ID and test number. Verify one call row, the received stages and the resulting follow-up. A delayed recording for that ID should enrich the same row. Replays must leave totals unchanged.
3. Reschedule using the calendar and hour and minute controls. Verify IST after reload. Clear the date and save to check Unscheduled. Confirm an opt-out disables follow-ups.

## Energia profiles

Open Priya Sharma in Demo. Her current call should show a home office, a budget question, a payment question and a callback. Switch to the earlier unanswered attempt. It must not inherit her conversation notes. Use Back to return to the same list. In Sandbox, send the [ten-field example](../lib/energia-example.json) with a fresh ID. Compare the profile with the next persona response. Buyer preferences must not overwrite Energia project details.
