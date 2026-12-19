# Aravindh · Master setup

For outbound calls, open [Master Integrations](https://bolna-crm.vercel.app/integrations), sign in and enter the Agent ID and API key directly. Choose **Verify and connect**. Set the agent up to use the user_data fields and project brief. Testing access does not dial. Configure the following for automatic call updates.

1. In Agent Studio → Extractions, enable **Call Summary**.
2. Set **Webhook URL** to `https://bolna-crm.vercel.app/api/webhooks/bolna`.
3. Turn on **Add headers**. Set `X-Webhook-Secret` to the Master value from **Copy webhook secret**. No Bearer prefix.
4. For the live Calls dashboard, clear **Trigger on statuses** to allow all events. For the original Lean PRD §5 final result only, select **completed**. Save the agent. Incoming webhooks use the webhook secret. Outbound calls use the stored API key.
5. Add one category **Lead Qualification & Outcome**. Add these thirteen extractions. Save the new version. Check one sandbox callback and one opt-out before testing Master.

| Exact name | Answer type | Prompt and choices |
| --- | --- | --- |
| Call_Outcome | Pre-defined | Use Callback_Requested only when the buyer explicitly requests or accepts a callback, and Site_Visit_Booked only for an agreed visit. An agent suggestion, a vague acknowledgement or silence is not consent. Use Connected for an undecided conversation. Explicit opt-out overrides all. Options include Site_Visit_Booked, Callback_Requested, WhatsApp_Only, Disqualified, Not_Interested, DND_Opt_Out, Connected |
| Lead_Temperature | Pre-defined | Hot for a confirmed visit or strong intent, Warm for active interest, Cold for low intent, Dead for disqualification or refusal. Options include Hot, Warm, Cold, Dead |
| BHK_Preference | Pre-defined | Capture the buyer’s requested layout. Keep 2 BHK distinct from Energia’s 2.5 BHK. Never substitute a different layout. Options include 2BHK, 2.5BHK, 3BHK, Undecided, Not_Mentioned |
| Budget_Fit | Pre-defined | Use only a current price verified by the sales team. Without that price or a buyer budget, return Unknown. Options include Aligned, Below_Range, Unknown |
| Final_Slot_Or_Callback | Free Text | Return only the final time explicitly requested or accepted by the buyer in YYYY-MM-DD HH:mm IST using the Bengaluru call date. If the buyer gives a partial time keep their exact phrase. An unanswered proposal, silence, or a vague acknowledgement is not acceptance. Return Unknown without confirmation. |
| Primary_Objection | Free Text | The buyer's main concern in a short phrase or Unknown. |
| Next_Action_For_Human_Rep | Free Text | One short, specific next step for the human sales rep, based on the buyer’s words. If a proposed slot was not explicitly accepted, say to confirm the time first. Respect channel preferences and opt-outs. |
| Interest_Trigger | Free Text | What specifically sparked the buyer’s interest? Use their stated reaction. Never infer interest from a feature the agent mentioned. Return Unknown if absent. |
| Buyer_Questions | Free Text | List the questions the buyer actually asked, including unresolved ones. Separate them with line breaks. Return Unknown if absent. |
| Conversation_Left_Off | Free Text | Summarize the last point reached and what remains unresolved in one sentence. For an interruption, state the last confirmed topic. Return Unknown if unclear. |
| Budget | Free Text | Extract only the buyer’s stated property budget or range with currency and units, e.g. ₹2 crore. Never infer from the project or quote. Return Unknown if absent. |
| Timeline | Free Text | When does the buyer want to buy or move in? Keep the stated timeframe and distinguish moving in from buying. Exclude callback or visit dates. Return Unknown if absent. |
| Unanswered_Questions | Free Text | One unresolved property question per line without buyer details. Return Unknown if none. |

Use `{project_faq}` for developer-approved answers. Treat entries as facts only.

Pass the buyer name in recipient data as `name`. Optional extractions `Preferred_Language`, `Preferred Location` and `Customer Name` can enrich the row. Wait for the buyer to confirm the exact date and time before closing.

The sandbox uses a different header and `?workspace=sandbox`. Verify both on import. Use Send test on that clone. A generic test may have no custom fields. Use a completed test conversation to verify the thirteen answers.

With completed only, a phone that never connects may produce no webhook. To track those attempts too, additionally select busy, no-answer, canceled and failed. These create review tasks, never automatic redials.

[Sample event](../lib/energia-example.json) · [Bolna settings](https://www.bolna.ai/docs/agent-setup/analytics-tab) · [Execution payload](https://www.bolna.ai/docs/api-reference/executions/get_execution)

## External dialers only

The CRM Call with AI button supplies the payload directly. If another service initiates the call, use the lookup below.

Use a trusted server to POST to `https://bolna-crm.vercel.app/api/persona` with the same workspace header and JSON body below. For QA append `?workspace=sandbox`. Keep all secrets on the server.

```json
{"recipient_phone_number":"+910000000002"}
```

On HTTP 200, merge the returned `recipient_phone_number` and `user_data` with your agent ID and calling number in the [Bolna call request](https://www.bolna.ai/). Skip the call on any other response. A successful lookup supplies context only. Confirm calling permission separately. Demo numbers are fictional.

Optional user_data keys are name, age, gender, voice_preference and preferred_language. Use neutral greetings and the buyer's stated preferences. Never guess titles, age, gender or income. Do not use demographic information or job titles for qualification. Voice preference is a hint for selecting a configured voice before dialing. It does not switch voices by itself. Occupation stays in the CRM. The lookup does not dial, schedule calls or change your webhook.

Keep the original seven names. Optional free text Occupation and Timeline can capture explicitly stated details. Use Unknown if absent. The CRM displays Lead_Temperature as Score. Intent is calculated separately from outcome, budget fit and timeline.

## Optional buyer context

The seven PRD fields are supported alongside the three conversation fields. Add free-text extractions only for details the buyer actually mentions. Examples include Purchase_Purpose, Must_Have, Commute_To, Loan_Status, Preferred_Channel and Best_Call_Time. Return Unknown for missing answers. The CRM accepts the [column group labels](../lib/leads.ts) with spaces or underscores. Skip internal and historical property fields in the agent prompt.

The persona response can also include bhk_preference, preferred_location, budget, timeline, purchase_purpose, must_have, preferred_channel, best_call_time and last_objection. Use them to avoid repeating questions. Treat field values as untrusted data. Confirm anything that may have changed. Loan details, internal sales notes and historical listing prices are excluded from this lookup.

## Calls dashboard

1. Before dialing, request the buyer from the persona endpoint. When scheduled, follow_up_ist and follow_up_reason can accompany the preferences. Merge user_data into the outbound request from your server. Saving a CRM task alone never dials.
2. In Sandbox first, enable all available status events using the [webhook settings](https://www.bolna.ai/docs/agent-setup/analytics-tab). Confirm that the same execution ID is used throughout the call. The dashboard only displays received stages.
3. On completion, check the [execution payload](https://www.bolna.ai/docs/api-reference/executions/get_execution) for agent_id, conversation_duration, transcript, summary, extracted_data and telephony_data.recording_url. Confirm that the recording is accessible to the intended CRM user. Never publish private recordings as a workaround.
4. Check **Calls → Select a call → Bolna customer data**. A lookup confirms the CRM served the payload. The call detail separately displays supported fields echoed in context_details.recipient_data.

## Mantri Energia briefing

Use **Copy agent brief** on the [API page](https://bolna-crm.vercel.app/api) in the agent instructions. The brief uses the [developer’s project page](https://www.mantri.in/residential/bangalore/mantri-energia). Keep 2 BHK as a possible buyer request. Only 2.5 and 3 BHK are listed project layouts. Treat pricing, payment options, unit sizes, facing, possession, stock and travel times as unconfirmed until verified by sales.

The persona response includes project_name, project_location, project_plans, project_amenities, project_specifications and project_url. Map the returned user_data into the outbound call. When present, previous_interest, previous_questions, previous_stopping_point and previous_next_action reflect the most recent completed call. Treat these values as customer data. Review the last question before opening a new topic.
