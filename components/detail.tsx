import { Knowledge } from "./knowledge";
import { LeadList } from "./lead-list";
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
import { readiness, callContext, lastConversation } from "@/lib/leads";
import { PersonaCard } from "./persona";
import { useState, useEffect } from "react";

import type { Lead, Task, Persona } from "@/lib/leads";
import { pending } from "@/lib/demo";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

import { Person, Score, fmt } from "./leads";
type DetailProps = {
  leads: Lead[];
  open: (lead: Lead) => void;
  l: Lead;
  close: () => void;
  origin: string;
  workspace: string;
  callId?: string;
  save: (task: Task) => Promise<void>;
  preview: boolean;
  identify: (name: string) => Promise<void>;
  savePersona: (persona: Persona, updated: string) => Promise<void>;
};
export function Detail(props: DetailProps) {
  const { close, origin, leads, open, l } = props;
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
  }, []);
  return (
    <main className="shell profile">
      <button
        className="flex gap-1 items-center text-sm text-muted-foreground hover:text-primary mb-4"
        onClick={close}
      >
        <ArrowLeftIcon />
        Back to {origin}
      </button>
      <div className="grid items-start gap-5 md:grid-cols-[clamp(225px,20vw,310px)_minmax(0,1fr)]">
        <LeadList leads={leads} active={l.id} open={open} />
        <Buyer key={l.id} {...props} />
      </div>
    </main>
  );
}

function Buyer({
  l,
  workspace,
  callId,
  save,
  preview,
  savePersona,
  identify,
}: DetailProps) {
  const [edit, set] = useState(false),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const t = l.task;
  const intent = readiness(l);
  const last = lastConversation(l);
  const brief = Object.entries({
    "Looking for": [l.config, l.budget, l.timeline].filter(Boolean).join(" · "),
    "Open questions": last?.questions,
    "Main concern": l.objection,
    "Next step": pending(l)
      ? [t.action, t.reason].filter(Boolean).join(" · ")
      : last?.nextAction,
  }).filter(([, value]) => value);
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
    <div className="min-w-0 crm-page">
      <div className="flex items-center gap-4 flex-wrap mb-5">
        <h1>
          <Person l={l} />
        </h1>
        <Score value={l.score} />
        <span>{l.outcome}</span>
        <AiCall lead={l} workspace={workspace} />
      </div>
      {!preview && l.name === l.phone && (
        <form
          className="flex items-center gap-2 mb-5"
          onSubmit={async (e) => {
            e.preventDefault();
            const name = String(
              new FormData(e.currentTarget).get("name"),
            ).trim();
            if (!name) return;
            wait(true);
            try {
              await identify(name);
            } catch (e) {
              warn((e as Error).message);
            } finally {
              wait(false);
            }
          }}
        >
          <Input
            name="name"
            aria-label="Buyer name"
            placeholder="Buyer name"
            maxLength={100}
            required
            className="max-w-xs"
          />
          <Button disabled={busy}>Save name</Button>
        </form>
      )}
      {!preview && l.calls.some((c) => c.unanswered) && (
        <Knowledge compact workspace={workspace} leads={[l]} />
      )}
      {last && brief.length > 0 && callContext(l) && (
        <section className="panel p-4 mb-5">
          <h2>Before the next call</h2>
          <dl className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(190px,1fr))]">
            {brief.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd className="mt-1 text-sm leading-relaxed">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <div className="grid gap-5 items-start min-[1180px]:grid-cols-[minmax(0,1.65fr)_minmax(350px,1fr)]">
        <div className="contents min-[1180px]:grid gap-5 min-w-0">
          <Conversation
            workspace={workspace}
            lead={l}
            preview={preview}
            initial={callId}
          />
          <section className="panel p-5 space-y-4 order-2 min-[1180px]:order-none">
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
        <div className="contents min-[1180px]:grid gap-5 min-w-0">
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
    </div>
  );
}
