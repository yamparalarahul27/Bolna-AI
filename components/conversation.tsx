import { CopyCallLink } from "./call-link";
import { RefreshCall } from "./ai-call";
import { useState } from "react";
import { LightbulbIcon } from "@phosphor-icons/react/Lightbulb";
import { ChatCircleTextIcon } from "@phosphor-icons/react/ChatCircleText";
import { FlagIcon } from "@phosphor-icons/react/Flag";
import { ArrowBendUpRightIcon } from "@phosphor-icons/react/ArrowBendUpRight";
import { Recording } from "./calls";
import { project, type Lead } from "@/lib/leads";
const when = (v: string) =>
  new Date(v).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
const duration = (n: number) =>
  n >= 60 ? Math.floor(n / 60) + "m " + Math.round(n % 60) + "s" : n + "s";
export function ProjectInfo() {
  return (
    <section className="panel p-5 space-y-3 order-1 lg:order-none">
      <div className="flex justify-between gap-3 items-center">
        <h2>{project.name}</h2>
        <a
          className="text-sm text-[#0065df]"
          href={project.url}
          target="_blank"
          rel="noreferrer"
        >
          Project page ↗
        </a>
      </div>
      <p>{project.location}</p>
      <div className="flex gap-2">
        {["2.5 BHK", "3 BHK"].map((v) => (
          <span
            key={v}
            className="bg-blue-50 text-blue-700 font-medium text-xs px-2 py-1 rounded-md"
          >
            {v}
          </span>
        ))}
      </div>
      <details>
        <summary>Agent talking points</summary>
        <p className="mt-3">{project.amenities}.</p>
        <p className="my-2">{project.specifications}</p>
        <p className="text-muted-foreground">
          Confirm price, availability and possession with sales.
        </p>
      </details>
    </section>
  );
}
export function Conversation({
  lead,
  initial,
  workspace,
  preview,
}: {
  lead: Lead;
  initial?: string;
  workspace: string;
  preview: boolean;
}) {
  const [id, pick] = useState(initial);
  const c = lead.calls.find((v) => v.id === id) ?? lead.calls[0];
  if (!c)
    return (
      <section className="panel p-6">
        <h2>Call history</h2>
        <p className="text-muted-foreground mt-3">No calls yet</p>
      </section>
    );
  const insights = [
    {
      title: "What caught their interest",
      icon: LightbulbIcon,
      color: "#b97300",
      value: c.interest,
    },
    {
      title: "Buyer questions",
      icon: ChatCircleTextIcon,
      color: "#0065df",
      value: c.questions,
    },
    {
      title: "Where they left off",
      icon: FlagIcon,
      color: "#805ad5",
      value: c.leftOff,
    },
    {
      title: "Next action",
      icon: ArrowBendUpRightIcon,
      color: "#228453",
      value: c.nextAction,
    },
  ];
  return (
    <section className="panel">
      <div className="p-5 border-b">
        <div className="flex justify-between items-center gap-3 flex-wrap">
          <h2>Call history ({lead.calls.length})</h2>
          <span className="text-xs text-muted-foreground">IST</span>
        </div>
        <div className="flex gap-2 mt-3 overflow-auto pb-1">
          {lead.calls.map((v) => (
            <button
              key={v.id}
              onClick={() => pick(v.id)}
              aria-pressed={c.id === v.id}
              className="shrink-0 rounded-lg border px-3 py-2 text-left aria-pressed:bg-blue-50 aria-pressed:border-blue-300 aria-pressed:text-blue-800 hover:bg-slate-50"
            >
              <span className="block text-sm font-medium">{when(v.at)}</span>
              <small className="capitalize">
                {v.outcome || v.status.replaceAll("-", " ")} ·{" "}
                {duration(v.duration)}
              </small>
            </button>
          ))}
        </div>
      </div>
      <div key={c.id} className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="break-all">{c.agent || "Bolna agent"}</h3>
          <span className="text-sm capitalize">
            {(c.stages || [c.status])
              .map((v) => v.replaceAll("-", " "))
              .join(" → ")}
          </span>
        </div>
        <Recording call={c} preview={preview} />
        {c.summary && <p className="leading-relaxed">{c.summary}</p>}
        {c.reason && (
          <small>Call ended · {c.reason.replaceAll("_", " ")}</small>
        )}
        {!preview && (
          <div className="flex flex-wrap items-center gap-2">
            <CopyCallLink key={c.id} workspace={workspace} id={c.id} />
            <RefreshCall workspace={workspace} id={lead.id} execution={c.id} />
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {insights.map(({ title, icon: Icon, color, value }) => (
            <div key={title} className="border rounded-xl p-4 space-y-2">
              <h3>
                <Icon size={19} weight="duotone" color={color} />
                {title}
              </h3>
              <p
                className={
                  "whitespace-pre-wrap leading-relaxed " +
                  (value ? "" : "text-muted-foreground")
                }
              >
                {value || "Not captured"}
              </p>
            </div>
          ))}
        </div>
        {c.transcript && (
          <details>
            <summary className="font-medium">Transcript</summary>
            <div className="mt-3 space-y-3">
              {c.transcript
                .split("\n")
                .filter(Boolean)
                .map((line, i) => (
                  <p className="leading-relaxed" key={i}>
                    {line}
                  </p>
                ))}
            </div>
          </details>
        )}
        {c.context && Object.keys(c.context).length > 0 && (
          <details>
            <summary>Customer data reported by Bolna</summary>
            <pre className="text-xs whitespace-pre-wrap break-all">
              {JSON.stringify(c.context, null, 2)}
            </pre>
          </details>
        )}
        <small className="break-all">Execution ID · {c.id}</small>
      </div>
    </section>
  );
}
