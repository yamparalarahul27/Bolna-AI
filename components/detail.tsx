import { PhoneIcon } from "@phosphor-icons/react/Phone";
import { CalendarDotsIcon } from "@phosphor-icons/react/CalendarDots";
import { CheckIcon } from "@phosphor-icons/react/Check";
import { ClockIcon } from "@phosphor-icons/react/Clock";
import { ContextDetails } from "./dataset";
import { readiness } from "@/lib/leads";
import { PersonaCard } from "./persona";
import { useState } from "react";

import type { Lead, Task, Persona } from "@/lib/leads";
import { pending } from "@/lib/demo";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "./ui/sheet";
import { Person, Score, fmt } from "./leads";
export function Detail({
  l,
  close,
  save,
  preview,
  savePersona,
}: {
  l: Lead;
  close: () => void;
  save: (task: Task) => Promise<void>;
  preview: boolean;
  savePersona: (persona: Persona, updated: string) => Promise<void>;
}) {
  const [edit, set] = useState(false),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const t = l.task;
  const intent = readiness(l);
  async function send(next: Task) {
    wait(true);
    warn("");
    try {
      await save(next);
      set(false);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <Sheet open onOpenChange={close}>
      <SheetContent className="w-full sm:max-w-[480px] overflow-y-auto p-6 gap-5">
        <SheetTitle>
          <Person l={l} />
        </SheetTitle>
        <SheetDescription className="flex gap-2 items-center">
          <Score value={l.score} />
          {l.outcome}
        </SheetDescription>
        <section className="task">
          <h3>
            <CalendarDotsIcon size={17} />
            Follow-up
          </h3>
          {l.outcome === "Do not contact" ? (
            <p>Opted out. Follow-ups are disabled.</p>
          ) : edit ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const due = String(f.get("due"));
                send({
                  state: due ? "Scheduled" : "Unscheduled",
                  action: String(f.get("action")).trim() || "Call back",
                  reason: String(f.get("reason")),
                  due,
                });
              }}
            >
              <label>
                Next action
                <Input
                  name="action"
                  maxLength={100}
                  defaultValue={t.action || "Call back"}
                  required
                />
              </label>
              <label>
                Date and time (IST)
                <Input name="due" type="datetime-local" defaultValue={t.due} />
              </label>
              <label>
                Reason
                <Input name="reason" maxLength={500} defaultValue={t.reason} />
              </label>
              <div className="flex gap-2">
                <Button disabled={busy}>Save follow-up</Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => set(false)}
                >
                  Back
                </Button>
              </div>
            </form>
          ) : (
            <>
              {t.action && (
                <>
                  <p>
                    <b>{t.action}</b> ·{" "}
                    {pending(l) ? fmt(t.due) + (t.due ? " IST" : "") : t.state}
                  </p>
                  <p>{t.reason}</p>
                </>
              )}
              <div className="flex flex-wrap gap-2 mt-3">
                <Button size="sm" onClick={() => set(true)}>
                  <ClockIcon />
                  {pending(l) && t.due ? "Reschedule" : "Schedule"}
                </Button>
                {pending(l) && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => send({ ...t, state: "Completed" })}
                    >
                      <CheckIcon />
                      Complete
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => send({ ...t, state: "Cancelled" })}
                    >
                      Cancel task
                    </Button>
                  </>
                )}
                {!preview && l.outcome !== "WhatsApp only" && l.phone && (
                  <Button size="sm" variant="outline" asChild>
                    <a href={"tel:" + l.phone}>
                      <PhoneIcon />
                      Call
                    </a>
                  </Button>
                )}
              </div>
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </section>
        {l.note && <p>{l.note}</p>}
        <section>
          <h3>
            Buyer intent ·{" "}
            {intent.blocked ? "Closed" : intent.points + " / 100"}
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            {intent.signals.map(([label, n]) => label + " +" + n).join(" · ") ||
              (intent.blocked ? l.outcome : "No confirmed signals")}
          </p>
        </section>
        <PersonaCard lead={l} save={savePersona} />
        <h3>Buyer preferences</h3>
        <dl className="grid grid-cols-2 gap-4">
          {Object.entries({
            Budget: l.budget,
            ...(l.sqft ? { Area: l.sqft + " ft²" } : {}),
            "Budget fit": l.fit,
            Language: l.language,
            Configuration: l.config,
            Location: l.location,
            Timeline: l.timeline,
            Objection: l.objection,
            "Site visit": l.visit,
          }).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v || "·"}</dd>
            </div>
          ))}
        </dl>
        <ContextDetails lead={l} />
        <h3>Call history ({l.calls.length})</h3>
        {l.calls.map((c) => (
          <section key={c.id} className="history">
            <strong>
              {c.status} · {c.duration}s
            </strong>
            <small>
              {new Date(c.at).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
              })}{" "}
              IST
            </small>
            <p>{c.summary}</p>
            {c.recording && (
              <>
                <small>{preview ? "Simulated call" : "Call recording"}</small>
                <audio
                  preload="none"
                  controls
                  src={c.recording}
                  className="mt-2 w-full"
                />
              </>
            )}
            {c.transcript && (
              <details>
                <summary>View transcript</summary>
                <p className="whitespace-pre-wrap">{c.transcript}</p>
              </details>
            )}
          </section>
        ))}
      </SheetContent>
    </Sheet>
  );
}
