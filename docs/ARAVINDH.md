# Aravindh · Master setup

1. In Agent Studio → Extractions, enable **Call Summary**.
2. Set **Webhook URL** to `https://bolna-crm-rahul27.vercel.app/api/webhooks/bolna`.
3. Turn on **Add headers**. Set `X-Webhook-Secret` to the Master value sent privately by Rahul. No Bearer prefix.
4. Set **Trigger on statuses** to **completed** per Lean PRD §5. Save agent. The CRM receives a POST after hangup. No Bolna API key is needed in the CRM.
5. Add one category **Lead Qualification & Outcome**. Add these seven extractions. Save the new version. Check one sandbox callback and one opt-out before testing Master.

| Exact name | Answer type | Prompt and choices |
| --- | --- | --- |
| Call_Outcome | Pre-defined | Choose the buyer's final outcome. Explicit opt-out overrides all. Choices: Site_Visit_Booked, Callback_Requested, WhatsApp_Only, Disqualified, Not_Interested, DND_Opt_Out |
| Lead_Temperature | Pre-defined | Hot for a confirmed visit or strong intent, Warm for active interest, Cold for low intent, Dead for disqualification or refusal. Choices: Hot, Warm, Cold, Dead |
| BHK_Preference | Pre-defined | Use the buyer's latest preference. Choices: 2BHK, 3BHK, Undecided, Not_Mentioned |
| Budget_Fit | Pre-defined | Compare the stated budget with the project starting price for the chosen unit. Never infer missing budgets. Choices: Aligned, Below_Range, Unknown |
| Final_Slot_Or_Callback | Free Text | Return only the final confirmed visit or callback in YYYY-MM-DD HH:mm IST, using the call date in Bengaluru. Discard all superseded times. If incomplete, keep the buyer's exact phrase. If absent, return Unknown. |
| Primary_Objection | Free Text | The buyer's main concern in a short phrase or Unknown. |
| Next_Action_For_Human_Rep | Free Text | One short action for sales. Respect a WhatsApp-only request or refusal. Never invent an appointment. |

Optional: pass buyer name in recipient data as `name`. Optional extractions `Preferred_Language`, `Budget`, `Timeline`, `Preferred Location` and `Customer Name` can enrich the row. The seven fields work alone. The agent should confirm the exact date and time aloud.

The sandbox uses a different header and `?workspace=sandbox`. Verify both on import. Use Send test on that clone. A generic test may have no custom fields. Use a completed test conversation to verify the seven answers.

With completed only, a phone that never connects may produce no webhook. To track those attempts too, additionally select busy, no-answer, canceled and failed. These create review tasks, never automatic redials.

[Sample event](../tests/lean.json) · [Bolna settings](https://www.bolna.ai/docs/agent-setup/analytics-tab) · [Execution payload](https://www.bolna.ai/docs/api-reference/executions/get_execution)
