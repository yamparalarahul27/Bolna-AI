# Shakti · QA checklist

Use your own clone. Import the v1 agent ID from Aravindh. Turn on Copy webhook URL, then **replace it with the sandbox URL** before any tests. Verify the custom header privately with Rahul. Save the clone.

- Sandbox webhook `https://bolna-crm-rahul27.vercel.app/api/webhooks/bolna?workspace=sandbox`
- Dashboard [Open CRM](https://bolna-crm-rahul27.vercel.app). Switch Demo to Sandbox. Use the sandbox access code in your private handoff.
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
