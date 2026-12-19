# Bolna CRM

A real estate CRM that turns Bolna voice agent calls into buyer profiles, scheduled follow-ups and site visits. Sales reps can review the last conversation, see what the buyer needs and pick up where the agent left off.

[Open CRM](https://bolna-crm.vercel.app) · [Agent API](https://bolna-crm.vercel.app/api) · [Agent setup](docs/ARAVINDH.md) · [QA checklist](docs/SHAKTI.md)

## Explore the demo

Open **Leads** and select **Recordings** to hear a simulated call. Open a buyer to review their transcript, budget and next action. Use **Follow-ups** to reschedule, complete or cancel a task. Dates and times are shown in IST.

The demo includes [500 buyer profiles and 1,250 calls](data/README.md). Switch the column group to explore buying needs, financing, sales activity or property details. Search across profiles and export the matching leads as a CSV.

| Workspace | Purpose | Access |
| --- | --- | --- |
| Demo | Fictional leads and browser-local edits | Public |
| Sandbox | Test an agent clone with sample contacts | QA or team access code |
| Master | Receive calls from the live agent | Team access code |

## Mantri Energia

Add a buyer using their phone number. Open the buyer profile from a lead or call to see the call history, recording, questions, interest, stopping point and next action. The project brief comes from [Mantri Energia](https://www.mantri.in/residential/bangalore/mantri-energia). The buyer’s target location, budget and historical sample properties are separate from the development’s specifications. For agent configuration, use **API → Copy agent brief** and **Copy schema**.

## Review agent calls

Open **Calls** and select an agent. The counts reflect reported executions for that agent and search. Conversion is the share of completed calls that booked a site visit. It counts bookings per call, including repeat buyers. Missed calls and active calls stay outside the denominator. Historical calls without recorded outcomes cannot contribute a confirmed booking.

Use **Recordings → Listen** to see the call summary, transcript, status history and audio when available. Playback requires a recording URL accessible to the browser. **Bolna customer data** on the profile shows the current pre-call payload and the most recent successful lookup. The scheduling calendar and 24-hour picker save Indian time, regardless of the browser time zone. Saving a task does not start a call. If Siri screens a call and the buyer never joins, the CRM schedules **Try calling again** one hour after the call ends, rounded up to the next IST minute. The reminder stays separate from buyer-requested callbacks. A team member confirms any new call.

## Access roles

Sign in on the CRM workspace as **Property Developer** to manage prospects, place calls and review results. Use **Bolna Support** on Integrations to configure the connection and webhook. Switching roles replaces the current session. Support cannot browse the CRM lead list or dial through the CRM. The webhook secret is privileged and also authorizes individual persona lookups.

Use independent random support codes in `BOLNA_SUPPORT_SECRET` and `SANDBOX_BOLNA_SUPPORT_SECRET`. Missing support codes disable setup. Existing CRM access codes are for developers. Enter Bolna credentials only on Integrations.

The call sends the dialable number in `recipient_phone_number`, the name as `lead_name` and `name`, and the project as `brochure_interest` and `project_name`. The prompt can reference `{buyer_context}`, `{call_date_ist}` and the individual project fields. Brochure interest identifies the project and does not establish that the buyer viewed a brochure.

## Connect a Bolna agent

1. Open [Integrations](https://bolna-crm.vercel.app/integrations?workspace=sandbox), choose the workspace and sign in. Enter the Agent ID and Bolna API key. Optionally enter a Bolna outbound number with its country code. **Verify and connect** checks access without dialing. Each workspace shares one connection among its signed-in users.
2. Open the [Sandbox API guide](https://bolna-crm.vercel.app/api?workspace=sandbox) and select **Copy setup**. In Agent Studio, configure the webhook, Call Summary and thirteen extraction fields.
3. Copy the URL and webhook secret from Integrations. Set the `X-Webhook-Secret` header in Bolna to the private Sandbox secret. Each workspace has its own webhook secret, separate from the CRM sign-in code.
4. Test a callback and an opt-out. Check the results in Sandbox before switching to the [Master configuration](https://bolna-crm.vercel.app/api).

From a buyer profile, choose **Call with AI**, check the agent, recipient and caller, and confirm only with permission to call. **Even Sandbox calls are real and can incur charges.** Demo never dials. The CRM builds the customer and Energia context on the server and sends it directly to Bolna. Use **Refresh call** on a reported execution to retrieve its latest status and media if webhooks are delayed. If the result is uncertain, check Bolna before retrying.

**Test connection** verifies access to the agent. **Edit connection** replaces credentials only after verification. **Disconnect** removes this workspace's saved connection and preserves history. To revoke the key itself or stop incoming webhooks, update the Bolna account.

| Method | Master endpoint | Purpose |
| --- | --- | --- |
| POST | `https://bolna-crm.vercel.app/api/webhooks/bolna` | Receive call outcomes and update the buyer record |
| POST | `https://bolna-crm.vercel.app/api/persona` | Look up buyer context before a call |

Append `?workspace=sandbox` to either endpoint for QA. The dashboard refreshes every two seconds while visible. The completed trigger covers connected calls. For the Calls dashboard, leave Trigger on statuses empty to receive all available stages and missed attempts. Follow-ups are manual. The Call button opens the dialer.

## Local

Use Node.js 22.17 or later. Create `.env.local` with four independent random secrets from the table below. Local data stays in `.data` unless a private Blob token is configured.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Run `npm test` for receiver tests and `npm run dataset` to regenerate the sample files.

| Variable | Use |
| --- | --- |
| WEBHOOK_SECRET | Master X-Webhook-Secret |
| SANDBOX_WEBHOOK_SECRET | Sandbox X-Webhook-Secret |
| CRM_SECRET | Team sign-in |
| SANDBOX_CRM_SECRET | QA sign-in, Sandbox only |
| BLOB_READ_WRITE_TOKEN | Required on Vercel, private Blob store |

To test locally with synthetic data, run this in the repo after starting the app.

```sh
node --env-file=.env.local --input-type=module -e '
import { readFileSync } from "node:fs";
const r=await fetch("http://127.0.0.1:3000/api/webhooks/bolna?workspace=sandbox",{method:"POST",headers:{"Content-Type":"application/json","X-Webhook-Secret":process.env.SANDBOX_WEBHOOK_SECRET},body:readFileSync("tests/sample.json")});
console.log(r.status,await r.text())'
```

Bolna credentials are entered in the CRM. The server encrypts them with AES-256-GCM using a workspace-specific key derived from the private Blob token on hosted deployments or a local random key in `.data/.connection-key`. Reconnect after changing the storage token or losing the local key. Local and hosted connections are separate. Keep workspace access codes private. Every user with workspace access can place calls and change the shared connection.

## Limits

Small demo teams only. One private lead file and a separate encrypted connection file per workspace, conditional writes, no automatic retention cleanup. Before storing real customer history at scale, add per-user access, retention controls and transactional storage. Phone numbers link repeat calls within a workspace. Calls without a usable number use execution ID. Retry events never dial. Use fictional contacts for demos.

Built with Next.js, [Phosphor](https://phosphoricons.com/), [shadcn/ui](https://github.com/shadcn-ui/ui) and [TanStack Table](https://github.com/TanStack/table).

## Demo data and scoring

500 fictional buyers include 488 homes drawn from the [Bengaluru House Price Data on Kaggle](https://www.kaggle.com/datasets/amitabhajoy/bengaluru-house-price-data). The historical property examples supply area, location, configuration and price. Contacts, occupations, buyer preferences and outcomes are simulated. Three scripted conversations use synthetic speech generated with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M). These are not customer calls or conversion data.

Score shows the agent's Lead_Temperature. Intent is a separate heuristic, not a probability. A visit earns 50, a callback 25 or WhatsApp interest 10, mutually exclusive. Aligned budget adds 30 and an explicit near-term timeline adds 20. Closed leads have zero. Missing evidence earns no points. Demographic fields and occupation never enter this calculation. Use the buyer's requested channel and respect opt-outs.

## Project Q&A

Property developers can review unanswered questions on a profile or in Q&A. Publish verified, non-personal answers for future CRM calls in that workspace. Edit or withdraw answers in Q&A. The agent reads `{project_faq}` at call start. Direct Bolna dashboard calls do not receive the CRM payload. Local and hosted answers are stored separately.
