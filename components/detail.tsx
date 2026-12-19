import { AiCall } from "./ai-call";
import { Conversation, ProjectInfo } from "./conversation";
import { ArrowLeftIcon } from "@phosphor-icons/react/ArrowLeft";
import { AgentContext } from "./calls";
import { Schedule } from "./schedule";
import { PhoneIcon } from "@phosphor-icons/react/Phone";
import { CalendarDotsIcon } from "@phosphor-icons/react/CalendarDots";
import { CheckIcon } from "@phosphor-icons/react/Check";
import { ClockIcon } from "@phosphor-icons/react/Clock";
import { ContextDetails } from "./dataset";
import { readiness, callContext } from "@/lib/leads";
import { PersonaCard } from "./persona";
import { useState, useEffect } from "react";

import type { Lead, Task, Persona } from "@/lib/leads";
import { pending } from "@/lib/demo";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

import { Person, Score, fmt } from "./leads";
export function Detail({
  l,
  close,
  origin,
  workspace,
  callId,
  save,
  preview,
  savePersona,
}: {
  l: Lead;
  close: () => void;
  origin: string;
  workspace: string;
  callId?: string;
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
  useEffect(() => {
    const y = window.scrollY;
    window.scrollTo(0, 0);
    const onKey = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !document.querySelector(
          '[data-state="open"][data-slot="popover-content"],[role="listbox"],[role="dialog"]',
        )
      )
        close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      requestAnimationFrame(() => window.scrollTo(0, y));
    };
  }, [l.id]);
  return (
    <main className="shell crm-page profile">
      <button
        className="flex gap-1 items-center text-sm text-muted-foreground hover:text-primary mb-4"
        onClick={close}
      >
        <ArrowLeftIcon />
        Back to {origin}
      </button>
      <div className="flex items-center gap-4 flex-wrap mb-5">
        <h1>
          <Person l={l} />
        </h1>
        <Score value={l.score} />
        <span>{l.outcome}</span>
        <AiCall lead={l} workspace={workspace} />
      </div>
      <div className="grid gap-5 items-start lg:grid-cols-[minmax(0,1.65fr)_minmax(380px,1fr)]">
        <div className="contents lg:grid gap-5 min-w-0">
          <Conversation
            workspace={workspace}
            lead={l}
            preview={preview}
            initial={callId}
          />
          <section className="panel p-5 space-y-4 order-2 lg:order-none">
            <h2>Buyer preferences</h2>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4">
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
          </section>
        </div>
        <div className="contents lg:grid gap-5 min-w-0">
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
                <Schedule due={t.due} />
                <label>
                  Reason
                  <Input
                    name="reason"
                    maxLength={500}
                    defaultValue={t.reason}
                  />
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
                      {pending(l)
                        ? fmt(t.due) + (t.due ? " IST" : "")
                        : t.state}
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
                  {!preview && callContext(l) && (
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

          <ProjectInfo />
          <section className="panel p-5 space-y-4">
            {l.note && !t.action && <p>{l.note}</p>}
            <section>
              <h3>
                Buyer intent ·{" "}
                {intent.blocked ? "Closed" : intent.points + " / 100"}
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                {intent.signals
                  .map(([label, n]) => label + " +" + n)
                  .join(" · ") ||
                  (intent.blocked ? l.outcome : "No confirmed signals")}
              </p>
            </section>
            <AgentContext lead={l} preview={preview} />
            <PersonaCard lead={l} save={savePersona} />
          </section>
        </div>
      </div>
    </main>
  );
}
