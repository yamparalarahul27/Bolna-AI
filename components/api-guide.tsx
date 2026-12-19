"use client";
import { useState } from "react";
import Link from "next/link";
import { CopyIcon } from "@phosphor-icons/react/Copy";
import { PlugsConnectedIcon } from "@phosphor-icons/react/PlugsConnected";
import { CodeIcon } from "@phosphor-icons/react/Code";
import { PhoneCallIcon } from "@phosphor-icons/react/PhoneCall";
import { Button } from "./ui/button";
import { agentBrief, project } from "@/lib/leads";
import fields from "@/lib/extractions.json";
import sample from "@/lib/energia-example.json";

const base = "https://bolna-crm.vercel.app/api";
const category = "Lead Qualification & Outcome";
const schema = fields
  .map((f) =>
    [f.name + " (" + f.kind + ")", f.prompt, f.options.join(", ")]
      .filter(Boolean)
      .join("\n"),
  )
  .join("\n\n");
const header = "X-Webhook-Secret";

function Copy({
  value,
  label,
  primary = false,
}: {
  value: string;
  label: string;
  primary?: boolean;
}) {
  const [state, set] = useState("");
  return (
    <Button
      variant={primary ? "default" : "outline"}
      size={primary ? "default" : "sm"}
      aria-label={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          set("Copied");
        } catch {
          set("Copy failed");
        }
        setTimeout(() => set(""), 1800);
      }}
    >
      <CopyIcon />
      <span aria-live="polite">{state || label}</span>
    </Button>
  );
}
function Endpoint({ url, label }: { url: string; label: string }) {
  return (
    <div className="flex items-center flex-wrap gap-2 rounded-lg bg-slate-50 p-3">
      <span className="rounded-md bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800">
        POST
      </span>
      <code className="min-w-0 flex-1 [overflow-wrap:anywhere] text-xs select-all">
        {url}
      </code>
      <Copy label={label} value={url} />
    </div>
  );
}
export function ApiGuide({ sandbox }: { sandbox: boolean }) {
  const workspace = sandbox ? "Sandbox" : "Master";
  const suffix = sandbox ? "?workspace=sandbox" : "";
  const webhook = base + "/webhooks/bolna" + suffix;
  const persona = base + "/persona" + suffix;
  const setup = [
    workspace + " · Bolna CRM",
    base + suffix,
    "Agent Studio → Extractions",
    "Call Summary on",
    "Trigger on completed for final results. For live activity and missed attempts, leave Trigger on statuses empty to receive all events.",
    "Webhook URL",
    webhook,
    "Header name",
    header,
    "Use the private " +
      workspace +
      " secret from Rahul as the header value. No Bearer prefix.",
    "Agent instructions",
    agentBrief,
    project.url,
    "Before dialing, POST recipient_phone_number to " +
      persona +
      " with the same private header. Include the returned user_data in the Bolna call.",
    "Category",
    category,
    "",
    schema,
  ].join("\n");
  return (
    <main className="shell crm-page">
      <div className="title gap-2">
        <h1>Agent API</h1>
        <Copy primary label="Copy setup" value={setup} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2 items-start">
        <div className="grid gap-5 min-w-0">
          <section className="panel p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2">
                <PlugsConnectedIcon
                  size={22}
                  color="#0073ff"
                  weight="duotone"
                />
                Webhook
              </h2>
              <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
                {["Master", "Sandbox"].map((w) => (
                  <Link
                    key={w}
                    aria-current={workspace === w ? "page" : undefined}
                    href={w === "Master" ? "/api" : "/api?workspace=sandbox"}
                    className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 aria-[current=page]:bg-white aria-[current=page]:text-[#0065df] aria-[current=page]:shadow-sm"
                  >
                    {w}
                  </Link>
                ))}
              </div>
            </div>
            <p>
              In Agent Studio → Extractions, enable Call Summary and Add
              headers.
            </p>
            <Endpoint url={webhook} label="Copy URL" />
            <div className="flex items-center gap-2 flex-wrap">
              <code className="text-sm mr-auto">{header}</code>
              <Copy value={header} label="Copy header" />
            </div>
            <p className="text-muted-foreground">
              Use the private {workspace} secret from Rahul without a Bearer
              prefix.
            </p>
            <div className="flex justify-between items-center border-t pt-4">
              <strong>Trigger on statuses</strong>
              <code className="text-sm text-[#0065df]">completed</code>
            </div>
            <p className="text-muted-foreground">
              For live call progress and missed attempts, leave the status
              filter empty to receive all events. Completed alone sends the
              final result.
            </p>
            <details className="border-t pt-3">
              <summary className="font-medium cursor-pointer">
                Sample webhook payload
              </summary>
              <pre className="my-3 overflow-auto text-xs bg-slate-50 p-3 rounded-lg">
                {JSON.stringify(sample, null, 2)}
              </pre>
              <Copy label="Copy JSON" value={JSON.stringify(sample, null, 2)} />
            </details>
          </section>
          <section className="panel p-4 sm:p-6 space-y-4">
            <h2 className="flex items-center gap-2">
              <PhoneCallIcon size={21} color="#ff7c17" weight="duotone" />
              Pre-call lookup
            </h2>
            <Endpoint url={persona} label="Copy endpoint" />
            <code className="block text-xs break-all">
              {JSON.stringify({ recipient_phone_number: sample.user_number })}
            </code>
            <p className="text-muted-foreground">
              Use the same header from your server. Pass the returned user_data
              to Bolna before dialing. Stop on any non-200 response.
            </p>
          </section>
          <section className="panel p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2>{project.name}</h2>
              <Copy label="Copy agent brief" value={agentBrief} />
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed">
              {agentBrief}
            </p>
            <a
              href={project.url}
              target="_blank"
              rel="noreferrer"
              className="text-primary"
            >
              Official project page ↗
            </a>
          </section>
        </div>
        <section className="panel p-4 sm:p-6">
          <div className="flex items-center flex-wrap gap-2 justify-between">
            <h2 className="flex gap-2 items-center">
              <CodeIcon size={22} color="#805ad5" weight="bold" />
              Extractions
            </h2>
            <Copy label="Copy schema" value={category + "\n\n" + schema} />
          </div>
          <p className="py-4">
            Category · <strong>{category}</strong>
          </p>
          {fields.map((f) => (
            <div key={f.name} className="border-t py-3 last:pb-0 space-y-2">
              <div className="flex justify-between gap-2 items-center flex-wrap">
                <code className="text-[13px] font-semibold break-all select-all">
                  {f.name}
                </code>
                <span className="text-xs text-muted-foreground">{f.kind}</span>
              </div>
              <p className="text-muted-foreground">{f.prompt}</p>
              {f.options.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {f.options.map((v) => (
                    <span
                      className="rounded-md px-2 py-1 text-xs text-slate-700 bg-slate-100 select-all"
                      key={v}
                    >
                      {v}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
