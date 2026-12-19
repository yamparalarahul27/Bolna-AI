# Bolna CRM

[Dashboard](https://bolna-crm-rahul27.vercel.app) · [Agent API](https://bolna-crm-rahul27.vercel.app/api) · [Aravindh setup](docs/ARAVINDH.md) · [Shakti QA](docs/SHAKTI.md)

Demo uses fictional records stored in the current browser. Choose Sandbox for QA or Master for real agent events. Enter the team access code, distinct from the webhook secret. The app refreshes every two seconds in a visible tab. Follow-ups are manual tasks in Indian time. The Call button opens the phone dialer. The app does not place unattended calls, send messages or reserve calendar slots.

## Local

Use Node 22.17+ and npm ci. Set four independent random secrets in .env.local using the names below. Run npm run dev and open http://localhost:3000. Use npm test for receiver tests. Local data stays in .data unless a private BLOB_READ_WRITE_TOKEN is configured. Hosted events appear on the hosted dashboard.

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

## Limits

Small demo teams only. One private JSON object per workspace, conditional writes, no automatic retention cleanup. Before storing real customer history at scale, add per-user access, retention controls and transactional storage. Phone numbers link repeat calls within a workspace. Calls without a usable number use execution ID. Retry events never dial. Use fictional contacts for demos.

Built with [shadcn/ui](https://github.com/shadcn-ui/ui) and [TanStack Table](https://github.com/TanStack/table).

## Demo data and scoring

500 fictional buyers include 488 homes drawn from the [Bengaluru House Price Data on Kaggle](https://www.kaggle.com/datasets/amitabhajoy/bengaluru-house-price-data). The historical property examples supply area, location, configuration and price. Contacts, occupations, buyer preferences and outcomes are simulated. Three scripted conversations use synthetic speech generated with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M). These are not customer calls or conversion data.

Score shows the agent's Lead_Temperature. Intent is a separate heuristic, not a probability. A visit earns 50, a callback 25 or WhatsApp interest 10, mutually exclusive. Aligned budget adds 30 and an explicit near-term timeline adds 20. Closed leads have zero. Missing evidence earns no points. Demographic fields and occupation never enter this calculation. Use the buyer's requested channel and respect opt-outs.

[Download demo CSV files and read the field guide](data/README.md).
