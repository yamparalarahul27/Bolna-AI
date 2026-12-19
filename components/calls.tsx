import { useState } from "react";
import { PhoneCallIcon } from "@phosphor-icons/react/PhoneCall";
import { WaveformIcon } from "@phosphor-icons/react/Waveform";
import { MapPinIcon } from "@phosphor-icons/react/MapPin";
import { ChartLineUpIcon } from "@phosphor-icons/react/ChartLineUp";
import {
  activeCall,
  callContext,
  callMetrics,
  type Lead,
  type Call,
} from "@/lib/leads";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import {
  Select,
  SelectValue,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "./ui/select";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "./ui/sheet";
import { Person } from "./leads";
const stamp = (at: string) =>
  new Date(at).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
const label = (s: string) => s.replaceAll("-", " ");
export function AgentContext({
  lead,
  preview,
}: {
  lead: Lead;
  preview: boolean;
}) {
  const context = callContext(lead);
  const [copied, set] = useState("");
  return (
    <details className="border-t pt-2">
      <summary className="font-medium">Bolna customer data</summary>
      {context ? (
        <>
          <p className="text-muted-foreground mt-2">
            {preview
              ? "Demo preview"
              : lead.lookupAt
                ? "Last lookup · " + stamp(lead.lookupAt) + " IST"
                : "No lookup recorded"}
          </p>
          <pre className="my-3 bg-slate-50 rounded-lg p-3 whitespace-pre-wrap break-all text-xs">
            {JSON.stringify(context, null, 2)}
          </pre>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  JSON.stringify(context, null, 2),
                );
                set("Copied");
              } catch {
                set("Copy failed");
              }
              setTimeout(() => set(""), 1800);
            }}
          >
            {copied || "Copy call data"}
          </Button>
        </>
      ) : (
        <p className="mt-2">Voice lookup unavailable</p>
      )}
    </details>
  );
}
export function Recording({ call, preview }: { call: Call; preview: boolean }) {
  const [broken, fail] = useState(false);
  if (!call.recording) return null;
  return (
    <>
      <small>{preview ? "Simulated call" : "Call recording"}</small>
      <audio
        aria-label="Call recording"
        preload="none"
        controls
        src={call.recording}
        onError={() => fail(true)}
        className="mt-2 w-full"
      />
      {broken && (
        <p role="alert">
          Recording unavailable. Check the recording link and Bolna access.
        </p>
      )}
    </>
  );
}
export function Calls({
  rows,
  preview,
  open,
}: {
  rows: Lead[];
  preview: boolean;
  open: (l: Lead) => void;
}) {
  const [filter, choose] = useState("All"),
    [agent, setAgent] = useState("all"),
    [query, search] = useState(""),
    [page, move] = useState(0),
    [selected, select] = useState("");
  const all = rows
    .flatMap((l) =>
      l.calls.map((c, i) => ({
        l,
        c: {
          ...c,
          agent: c.agent || (preview ? "Ananya" : "Unassigned"),
          outcome:
            c.outcome ??
            (preview && i === 0 && c.status === "completed"
              ? l.outcome
              : undefined),
        },
      })),
    )
    .sort((a, b) => b.c.at.localeCompare(a.c.at));
  const agents = [...new Set(all.map((x) => x.c.agent))];
  const scope = all.filter(
    ({ c, l }) =>
      (agent === "all" || agent === c.agent) &&
      [l.name, l.phone, c.id, c.agent, c.outcome, c.summary]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const stats = callMetrics(scope.map((x) => x.c));
  const match = scope.filter(
    ({ c }) =>
      filter === "All" ||
      (filter === "Active"
        ? activeCall(c)
        : filter === "Recordings"
          ? !!c.recording
          : filter === "Booked"
            ? c.outcome === "Visit booked"
            : filter === "Completed"
              ? c.status === "completed"
              : !activeCall(c) && c.status !== "completed"),
  );
  const index = Math.min(page, Math.max(0, Math.ceil(match.length / 20) - 1));
  const current = all.find((x) => x.c.id === selected);
  const c = current?.c;
  return (
    <>
      <section className="metrics">
        {[
          {
            name: "Calls",
            value: scope.length,
            icon: PhoneCallIcon,
            color: "#0073ff",
            key: "All",
          },
          {
            name: "Completed",
            value: stats.completed,
            icon: WaveformIcon,
            color: "#805ad5",
            key: "Completed",
          },
          {
            name: "Visits booked",
            value: stats.bookings,
            icon: MapPinIcon,
            color: "#31a752",
            key: "Booked",
          },
          {
            name: "Conversion",
            value: stats.conversion,
            icon: ChartLineUpIcon,
            color: "#ff7c17",
            key: "Booked",
          },
        ].map(({ name, value, icon: Icon, color, key }) => (
          <button
            key={name}
            onClick={() => {
              choose(key);
              move(0);
            }}
          >
            <div>
              <span>
                <Icon weight="duotone" size={20} color={color} />
                {name}
              </span>
              <b>{value}</b>
            </div>
            {name === "Conversion" && (
              <small>
                {stats.bookings} / {stats.completed} completed
              </small>
            )}
          </button>
        ))}
      </section>
      <section className="panel">
        <div className="controls">
          <div className="filters">
            {[
              "All",
              "Active",
              "Completed",
              "Missed",
              "Booked",
              "Recordings",
            ].map((key) => (
              <button
                key={key}
                aria-pressed={filter === key}
                onClick={() => {
                  choose(key);
                  move(0);
                }}
              >
                {key}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Select
              value={agent}
              onValueChange={(v) => {
                setAgent(v);
                move(0);
              }}
            >
              <SelectTrigger
                aria-label="Agent"
                className="w-40 [&>span]:truncate"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All agents</SelectItem>
                {agents.map((v) => (
                  <SelectItem value={v} key={v}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              aria-label="Search calls"
              placeholder="Search calls…"
              className="w-52 max-w-full"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                move(0);
              }}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                {[
                  "Buyer",
                  "Agent",
                  "Started (IST)",
                  "Status",
                  "Duration",
                  "Outcome",
                  "Recording",
                  "",
                ].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {match.slice(index * 20, (index + 1) * 20).map(({ c, l }) => (
                <tr key={c.id} onClick={() => select(c.id)}>
                  <td>
                    <button className="text-left" onClick={() => select(c.id)}>
                      <Person l={l} />
                    </button>
                  </td>
                  <td title={c.agent}>
                    <div className="max-w-40 truncate">{c.agent}</div>
                  </td>
                  <td>{stamp(c.at)}</td>
                  <td>
                    <span
                      className={
                        "capitalize rounded-md px-2 py-1 text-xs " +
                        (activeCall(c)
                          ? "bg-blue-50 text-blue-700"
                          : c.status === "completed"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-orange-50 text-orange-800")
                      }
                    >
                      {label(c.status)}
                    </span>
                  </td>
                  <td>{c.duration ? c.duration + "s" : "·"}</td>
                  <td>{c.outcome || "·"}</td>
                  <td>
                    {c.recording ? (
                      <Button size="sm" variant="outline">
                        <WaveformIcon />
                        Listen
                      </Button>
                    ) : (
                      "·"
                    )}
                  </td>
                  <td />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!match.length && (
          <div className="empty">
            {all.length ? "No matching calls" : "Waiting for Bolna call events"}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-end gap-2 p-3 text-sm">
          <span className="mr-auto text-muted-foreground">
            {preview ? "Simulated calls" : "Reported by Bolna"} · {match.length}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={!index}
            onClick={() => move(index - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={(index + 1) * 20 >= match.length}
            onClick={() => move(index + 1)}
          >
            Next
          </Button>
        </div>
      </section>
      {current && c && (
        <Sheet open onOpenChange={() => select("")}>
          <SheetContent className="w-full sm:max-w-[480px] overflow-y-auto p-6 gap-4">
            <SheetTitle>
              <Person l={current.l} />
            </SheetTitle>
            <SheetDescription>
              {stamp(c.at)} IST · {c.duration}s · {c.outcome || label(c.status)}
            </SheetDescription>
            <section className="history">
              <h3>{c.agent}</h3>
              <p className="capitalize">
                {(c.stages || [c.status]).map(label).join(" → ")}
              </p>
              {c.reason && <p>{label(c.reason)}</p>}
              <p className="mb-3">{c.summary}</p>
              <Recording call={c} preview={preview} />
            </section>
            <Button
              variant="outline"
              onClick={() => {
                select("");
                open(current.l);
              }}
            >
              Open buyer
            </Button>
            {c.transcript && (
              <section>
                <h3>Transcript</h3>
                <p className="mt-2 whitespace-pre-wrap leading-relaxed">
                  {c.transcript}
                </p>
              </section>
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
          </SheetContent>
        </Sheet>
      )}
    </>
  );
}
