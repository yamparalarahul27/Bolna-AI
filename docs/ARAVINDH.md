# Bolna CRM · master agent setup

In Agent Studio → Extractions, enable Call Summary. Add a category named **Lead Qualification**. Add each row below as a separate extraction. Use Free Text unless choices are listed. Copy the field names exactly. The raw call ID and customer phone come from Bolna.

### Webhook configuration
- Master URL `https://bolna-crm-rahul27.vercel.app/api/webhooks/bolna`
- Rahul and QA clones use `https://bolna-crm-rahul27.vercel.app/api/webhooks/bolna?workspace=sandbox`
- Add headers → `X-Webhook-Secret` → private value from Rahul. No Bearer prefix. Never put the value in a shared doc or the URL.
- Leave **Trigger on statuses** empty for all statuses. The receiver ignores intermediate events including call-disconnected. Save agent, then use **Send test** in the sandbox. Confirm one lead appears in the sandbox dashboard. For clones verify both the URL and header after import.
- Save a version before copying settings into Master. Test a confirmed callback and an explicit refusal before the demo.

### Extraction schema

Use the buyer's final corrected answer. For absent free text return Unknown. Never infer a booking from an agent suggestion. Resolve dates against the call date in Asia/Kolkata. Have the agent repeat the exact date and time aloud for confirmation.

| Name | Answer type or choices | Extraction prompt |
| --- | --- | --- |
| Customer Name | Free Text | Buyer name only. Exclude agent and builder. Unknown if absent. |
| Budget | Free Text | Buyer's stated budget in INR, preserve lakh/crore range. Exclude project offer prices. |
| Configuration | Free Text | Requested home type e.g. 3 BHK. |
| Preferred Location | Free Text | Preferred neighbourhood or corridor. |
| Timeline | Free Text | Purchase or move-in timeline, not callback timing. |
| Objection Raised | Free Text | Summarize the buyer's main concern in a short phrase. |
| Site Visit Time | Free Text | Only an agreed site visit, YYYY-MM-DD HH:mm IST. Unknown if cancelled, tentative or absent. |
| Lead Score | Hot, Warm, Cold, Unknown | Hot for confirmed visit or near-term intent, Warm for interest, Cold for rejection, Unknown if insufficient evidence. |
| Call Outcome | Callback requested, Visit booked, Visit cancelled, Information requested, Interested, Not interested, Do not contact, Incomplete | Final disposition. Explicit opt-out always takes precedence. Use Visit cancelled for a withdrawn booking. |
| Follow-up Required | Yes, No | Yes for requested callback, pending information or agreed next step. No for opt-out, rejection or no further action. |
| Follow-up Date | Free Text | Final agreed callback date YYYY-MM-DD in IST. Unknown if absent or ambiguous. Never use the site visit date by default. |
| Follow-up Time | Free Text | Final agreed callback time HH:mm in 24-hour IST. Unknown for vague times. |
| Follow-up Reason | Free Text | State the reason and any incomplete or relative timing in the buyer's words. |
| Next Action | Free Text | Short requested action such as Call back, Send brochure or Confirm visit. Unknown if no action. |

No automated dialing or messaging. A missed, busy or cancelled attempt goes to manual review unless a scheduled task exists. Opt-outs suppress follow-ups for the same number within that workspace.

[Bolna settings](https://www.bolna.ai/docs/agent-setup/analytics-tab) · [Webhook](https://www.bolna.ai/docs/guides/post-call/polling-call-status-webhooks) · [Execution shape](https://www.bolna.ai/docs/api-reference/executions/get_execution)
