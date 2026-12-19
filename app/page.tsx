"use client";
import Link from "next/link";
import { CodeIcon } from "@phosphor-icons/react/Code";
import { Brand } from "@/components/brand";
import { SquaresFourIcon } from "@phosphor-icons/react/SquaresFour";
import { UsersThreeIcon } from "@phosphor-icons/react/UsersThree";
import { CalendarDotsIcon } from "@phosphor-icons/react/CalendarDots";
import { MapPinIcon } from "@phosphor-icons/react/MapPin";
import { PlusIcon } from "@phosphor-icons/react/Plus";
import { ArrowRightIcon } from "@phosphor-icons/react/ArrowRight";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/MagnifyingGlass";
import { PhoneCallIcon } from "@phosphor-icons/react/PhoneCall";
import { ClockIcon } from "@phosphor-icons/react/Clock";
import { CaretRightIcon } from "@phosphor-icons/react/CaretRight";
import { SignOutIcon } from "@phosphor-icons/react/SignOut";
import { BuildingsIcon } from "@phosphor-icons/react/Buildings";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { FireIcon } from "@phosphor-icons/react/Fire";
import { useEffect, useState, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Dataset } from "@/components/dataset";
import { Leads } from "@/components/leads";
import { PersonaFields, readPersona } from "@/components/persona";
import { Calls } from "@/components/calls";
import { Detail } from "@/components/detail";
import { loadDemo, ist, pending } from "@/lib/demo";
import { emptyTask, type Lead } from "@/lib/leads";
const pages = ["Overview", "Leads", "Follow-ups", "Site visits", "Calls"];
const nav = [
  SquaresFourIcon,
  UsersThreeIcon,
  CalendarDotsIcon,
  MapPinIcon,
  PhoneCallIcon,
];
const modes = ["Demo", "Sandbox", "Master"];
const metrics = ["Total leads", "Hot leads", "Follow-ups", "Site visits"];
const icons = [UsersThreeIcon, FireIcon, CalendarDotsIcon, BuildingsIcon];
const tones = ["#0073ff", "#fe5f5f", "#ff7c17", "#55c336"];
const groups = [
  "All",
  "Overdue",
  "Today",
  "Upcoming",
  "Unscheduled",
  "Completed",
  "Cancelled",
];
const scoreOptions = [
  "All",
  "Hot",
  "Warm",
  "Cold",
  "Dead",
  "Unknown",
  "Recordings",
];
function group(l: Lead, now: string) {
  if (!pending(l)) return l.task.action ? l.task.state : "";
  return !l.task.due
    ? "Unscheduled"
    : l.task.due < now
      ? "Overdue"
      : l.task.due.startsWith(now.slice(0, 10))
        ? "Today"
        : "Upcoming";
}
async function api(work: string, body?: object) {
  const r = await fetch(
    "/api/crm?workspace=" + work.toLowerCase(),
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  if (!r.ok) throw new Error((await r.json()).error || "Connection failed");
  return r.json();
}
function Trend({ data, color }: { data: Lead[]; color: string }) {
  const counts = Array.from(
    { length: 7 },
    (_, i) =>
      data.filter((l) =>
        ist(Date.parse(l.updated)).startsWith(
          ist(Date.now() - (6 - i) * 86400000).slice(0, 10),
        ),
      ).length,
  );
  return (
    <svg
      className="trend"
      viewBox="0 0 80 32"
      role="img"
      aria-label={"Leads last updated each day this week " + counts.join(", ")}
    >
      {counts.map((v, i) => {
        const y = 29 - (26 * v) / Math.max(1, ...counts);
        return (
          <rect
            key={i}
            x={i * 11}
            y={y}
            height={32 - y}
            width={7}
            rx={2}
            fill={color}
            opacity={i === 6 ? 1 : 0.26 + i * 0.06}
          >
            <title>{v} updated</title>
          </rect>
        );
      })}
    </svg>
  );
}
export default function Home() {
  const [rows, setRows] = useState<Lead[]>([]),
    [mode, modeSet] = useState("Demo"),
    [page, pageSet] = useState(0),
    [filter, filterSet] = useState("All"),
    [groupName, changeGroup] = useState("Summary"),
    [search, searchSet] = useState(""),
    [callId, setCallId] = useState<string>(),
    [selected, select] = useState(""),
    [popup, pop] = useState(""),
    [error, warn] = useState(""),
    [now, tick] = useState(""),
    [sync, syncSet] = useState(""),
    [message, say] = useState("");
  const version = useRef(0);
  useEffect(() => {
    const stored = localStorage.getItem("bolna-mode") || "Demo";
    const m = modes.includes(stored) ? stored : "Demo";
    tick(ist());
    modeSet(m);
    if (m === "Demo") setRows(loadDemo());
    const handle = setInterval(() => tick(ist()), 15000);
    return () => clearInterval(handle);
  }, []);
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => say(""), 4200);
    return () => clearTimeout(id);
  }, [message]);
  useEffect(() => {
    if (mode === "Demo" || popup === mode) return;
    let alive = true,
      loading = false;
    async function refresh() {
      if (loading || document.hidden) return;
      loading = true;
      const current = version.current;
      try {
        const list: Lead[] = await api(mode);
        if (alive && current === version.current) {
          setRows(list);
          syncSet("Live");
        }
      } catch (e) {
        if (alive && current === version.current) {
          syncSet("Offline");
          if ((e as Error).message.includes("access code")) {
            setRows([]);
            pop(mode);
          }
        }
      } finally {
        loading = false;
      }
    }
    refresh();
    const handle = setInterval(refresh, 2000);
    return () => {
      alive = false;
      clearInterval(handle);
    };
  }, [mode, popup]);
  const preview = mode === "Demo";
  function navigate(i: number, f = "All") {
    pageSet(i);
    filterSet(f);
    searchSet("");
    select("");
  }
  function switchTo(m: string, list: Lead[]) {
    version.current++;
    modeSet(m);
    localStorage.setItem("bolna-mode", m);
    setRows(list);
    navigate(0);
    pop("");
    warn("");
    syncSet(m === "Demo" ? "" : "Live");
  }
  function update(list: Lead[]) {
    version.current++;
    setRows(list);
    if (preview) localStorage.setItem("bolna-demo", JSON.stringify(list));
  }
  async function enter(m: string, code?: string) {
    warn("");
    if (m === "Demo") {
      switchTo(m, loadDemo());
      return;
    }
    try {
      if (code) await api(m, { kind: "login", code });
      switchTo(m, await api(m));
    } catch (e) {
      pop(m);
      if (code) warn((e as Error).message);
    }
  }
  if (!now) return <main>Loading leads…</main>;
  const active = rows.find((l) => l.id === selected);
  const tasks = rows
    .filter(pending)
    .sort((a, b) => (a.task.due || "z").localeCompare(b.task.due || "z"));
  const visits = rows
    .filter((l) => l.visit)
    .sort((a, b) => a.visit.localeCompare(b.visit));
  const pools = [
    rows,
    rows.filter(
      (l) =>
        l.score === "Hot" &&
        l.outcome !== "Do not contact" &&
        l.outcome !== "Not interested",
    ),
    tasks,
    visits,
  ];
  const day = now.slice(0, 10);
  const today = tasks.filter((l) => l.task.due.startsWith(day));
  const overdue = tasks.filter((l) => group(l, now) === "Overdue");
  let list =
    page === 3
      ? visits
      : page === 2
        ? filter === "All"
          ? tasks
          : rows.filter((l) => group(l, now) === filter)
        : filter === "Hot"
          ? pools[1]
          : filter === "All"
            ? rows
            : filter === "Recordings"
              ? rows.filter((l) => l.calls.some((c) => c.recording))
              : rows.filter((l) => l.score === filter);
  if (search)
    list = list.filter((l) =>
      [
        l.name,
        l.phone,
        ...Object.values(l.persona || {}),
        ...Object.values(l.context || {}),
        l.timeline,
        l.task.action,
        l.visit,
        ...l.calls.flatMap((c) => [
          c.summary,
          c.questions,
          c.interest,
          c.leftOff,
          c.nextAction,
        ]),
        l.location,
        l.config,
        l.outcome,
        l.task.reason,
        l.language,
        l.objection,
        l.note,
        l.budget,
        l.fit,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
    );
  const open = (l: Lead, id?: string) => {
    setCallId(id);
    select(l.id);
  };
  const view = pages[page];
  const overview = page === 0;
  return (
    <>
      <header>
        <div className="shell bar">
          <button
            onClick={() => navigate(0)}
            className="brand"
            aria-label="Bolna CRM overview"
          >
            <Brand />
          </button>
          <nav>
            {pages.map((label, i) => {
              const Icon = nav[i];
              return (
                <button
                  key={label}
                  aria-current={page === i ? "page" : undefined}
                  onClick={() => navigate(i)}
                >
                  <Icon size={18} weight={page === i ? "fill" : "regular"} />
                  {label}
                </button>
              );
            })}
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              className="flex gap-1 items-center text-sm text-[#545e6d] hover:text-primary font-medium"
              href={mode === "Sandbox" ? "/api?workspace=sandbox" : "/api"}
            >
              <CodeIcon size={18} weight="bold" />
              API
            </Link>
            <Select value={mode} onValueChange={(m) => enter(m)}>
              <SelectTrigger
                aria-label="Workspace"
                size="sm"
                className="gap-2 rounded-lg border-transparent px-2 text-[13px] font-medium shadow-none hover:bg-accent data-[state=open]:bg-accent"
              >
                <span
                  className={
                    "dot shrink-0 " +
                    (preview ? "demo" : sync === "Live" ? "" : "off")
                  }
                />
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end" className="min-w-36">
                {modes.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {preview ? (
              <span className="avatar av4">RY</span>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Sign out"
                onClick={async () => {
                  await api(mode, { kind: "logout" });
                  enter("Demo");
                }}
              >
                <SignOutIcon />
              </Button>
            )}
          </div>
        </div>
      </header>
      <main hidden={!!active} key={view} className="shell crm-page">
        <div className="title">
          <h1>{view}</h1>
          {sync === "Offline" && <span role="alert">Reconnecting</span>}
          <Button
            onClick={() => {
              warn("");
              pop("Add lead");
            }}
          >
            <PlusIcon weight="bold" />
            Add lead
          </Button>
        </div>
        {overview && (
          <section className="metrics">
            {metrics.map((label, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={label}
                  onClick={() =>
                    navigate(i === 0 ? 1 : i, i === 1 ? "Hot" : "All")
                  }
                >
                  <div>
                    <span>
                      <Icon weight="duotone" size={20} color={tones[i]} />
                      {label}
                    </span>
                    <b>{pools[i].length}</b>
                  </div>
                  <Trend data={pools[i]} color={tones[i]} />
                </button>
              );
            })}
          </section>
        )}
        {page === 4 ? (
          <Calls key={mode} rows={rows} preview={preview} open={open} />
        ) : (
          <div className={overview ? "overview" : ""}>
            <section className="panel min-w-0">
              {overview ? (
                <div className="sectionTitle">
                  <h2>Recent leads</h2>
                  <button onClick={() => navigate(1)}>
                    View all <ArrowRightIcon />
                  </button>
                </div>
              ) : (
                <div className="controls">
                  <div className="filters">
                    {(page === 2
                      ? groups
                      : page === 1
                        ? scoreOptions
                        : ["All"]
                    ).map((f) => (
                      <button
                        aria-pressed={filter === f}
                        key={f}
                        onClick={() => filterSet(f)}
                      >
                        {page === 2 && f === "All" ? "Open" : f}
                      </button>
                    ))}
                  </div>
                  {page === 1 && (
                    <Dataset
                      rows={list}
                      group={groupName}
                      change={changeGroup}
                    />
                  )}
                  <div className="relative">
                    <MagnifyingGlassIcon
                      className="absolute left-3 top-2.5 text-gray-500"
                      size={16}
                    />
                    <Input
                      className="pl-9"
                      placeholder="Search leads…"
                      aria-label="Search leads"
                      value={search}
                      onChange={(e) => searchSet(e.target.value)}
                    />
                  </div>
                </div>
              )}
              <Leads
                key={view + filter + search + groupName}
                group={groupName}
                rows={list}
                open={open}
                view={view}
              />
            </section>
            {overview && (
              <aside className="panel">
                <div className="sectionTitle">
                  <h2>Today’s follow-ups</h2>
                  <button onClick={() => navigate(2)}>
                    View all <ArrowRightIcon />
                  </button>
                </div>
                {overdue.length > 0 && (
                  <button
                    className="overdue"
                    onClick={() => navigate(2, "Overdue")}
                  >
                    <ClockIcon size={15} />
                    {overdue.length} overdue <CaretRightIcon size={15} />
                  </button>
                )}
                <div className="timeline">
                  {today.slice(0, 5).map((l) => (
                    <button key={l.id} onClick={() => open(l)}>
                      <time>
                        {new Date(l.task.due + "+05:30").toLocaleTimeString(
                          "en-US",
                          {
                            hour: "numeric",
                            minute: "2-digit",
                            timeZone: "Asia/Kolkata",
                          },
                        )}
                      </time>
                      <span className="node">
                        {l.task.action.startsWith("Call") ? (
                          <PhoneCallIcon size={15} />
                        ) : (
                          <CalendarDotsIcon size={15} />
                        )}
                      </span>
                      <span>
                        <strong>{l.name}</strong>
                        <small>{l.task.action}</small>
                      </span>
                    </button>
                  ))}
                  {!today.length && (
                    <div className="empty">No follow-ups today</div>
                  )}
                </div>
                <button
                  className="review"
                  onClick={() => navigate(2, "Unscheduled")}
                >
                  Unscheduled <b>{tasks.filter((l) => !l.task.due).length}</b>
                  <CaretRightIcon size={15} />
                </button>
              </aside>
            )}
          </div>
        )}
      </main>
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
      {active && (
        <Detail
          key={active.id}
          origin={view}
          callId={callId}
          l={active}
          close={() => select("")}
          preview={preview}
          savePersona={async (persona, updated) => {
            update(
              preview
                ? rows.map((l) => (l.id === active.id ? { ...l, persona } : l))
                : await api(mode, {
                    kind: "persona",
                    id: active.id,
                    updated,
                    persona,
                  }),
            );
            say("Persona saved");
          }}
          save={async (task) => {
            update(
              preview
                ? rows.map((l) => (l.id === active.id ? { ...l, task } : l))
                : await api(mode, {
                    kind: "update",
                    id: active.id,
                    updated: active.updated,
                    task,
                  }),
            );
            say("Follow-up saved");
          }}
        />
      )}
      <Dialog
        open={!!popup}
        onOpenChange={() => {
          pop("");
          warn("");
          if (!preview && sync === "Offline") enter("Demo");
        }}
      >
        <DialogContent className="sm:max-w-[460px] max-h-[92dvh] overflow-y-auto">
          <DialogTitle>
            {popup === "Add lead" ? popup : "Open " + popup}
          </DialogTitle>
          <DialogDescription>
            {popup === "Add lead"
              ? "Add a buyer to " + mode + "."
              : "Use the team access code for the private CRM."}
          </DialogDescription>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const values = Object.fromEntries(
                new FormData(e.currentTarget),
              ) as Record<string, string>;
              if (popup !== "Add lead") {
                await enter(popup, values.code);
                return;
              }
              let phone = values.phone.replace(/[\s()-]/g, "");
              if (/^\d{10}$/.test(phone)) phone = "+91" + phone;
              if (
                !/^\+\d{8,15}$/.test(phone) ||
                rows.some((l) => l.phone === phone)
              ) {
                warn("Enter a valid, unique phone number.");
                return;
              }
              try {
                const persona = readPersona(new FormData(e.currentTarget));
                values.name = values.name.trim() || phone;
                const lead: Lead = {
                  persona,
                  id: phone,
                  phone,
                  name: values.name.trim(),
                  budget: values.budget,
                  config: values.config,
                  location: values.location,
                  updated: new Date().toISOString(),
                  outcome: "New lead",
                  score: "Unknown",
                  visit: "",
                  timeline: "",
                  objection: "",
                  calls: [],
                  task: emptyTask,
                };
                update(
                  preview
                    ? [lead, ...rows]
                    : await api(mode, {
                        kind: "create",
                        ...values,
                        phone,
                        persona,
                      }),
                );
                pop("");
                navigate(1);
                select(phone);
              } catch (e) {
                warn((e as Error).message);
              }
            }}
          >
            {popup === "Add lead" ? (
              <>
                {Object.entries({
                  name: "Buyer name",
                  phone: "Phone number",
                  location: "Preferred location",
                  config: "Configuration",
                  budget: "Budget",
                }).map(([name, label], i) => (
                  <label key={name}>
                    {label}
                    <Input
                      name={name}
                      required={name === "phone"}
                      maxLength={40}
                      pattern={i === 0 ? ".*\\S.*" : undefined}
                      placeholder={
                        [
                          "Optional",
                          "+91",
                          "Neighbourhood",
                          "3 BHK",
                          "₹1.2 Cr",
                        ][i]
                      }
                    />
                  </label>
                ))}
                <PersonaFields />
              </>
            ) : (
              <label>
                Access code
                <Input type="password" name="code" required />
              </label>
            )}
            {error && <p role="alert">{error}</p>}
            <Button className="w-full">
              {popup === "Add lead" ? "Add lead" : "Sign in"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
