"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { WaveformIcon } from "@phosphor-icons/react/Waveform";
import { PlugsConnectedIcon } from "@phosphor-icons/react/PlugsConnected";
import { CopyIcon } from "@phosphor-icons/react/Copy";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import {
  IntegrationError,
  requestIntegration,
  type ConnectedAgent,
} from "@/lib/integration";

export function Integration({ workspace }: { workspace: string }) {
  const [agent, setAgent] = useState<ConnectedAgent | null>(null),
    [status, setStatus] = useState("loading"),
    [message, say] = useState(""),
    [last, setLast] = useState(""),
    [invalid, setInvalid] = useState(false),
    [error, warn] = useState(""),
    [busy, setBusy] = useState(false),
    [replace, edit] = useState(false),
    [confirm, ask] = useState(false);
  const suffix = workspace === "Sandbox" ? "?workspace=sandbox" : "";
  const url = "https://bolna-crm.vercel.app/api/webhooks/bolna" + suffix;
  function failed(e: unknown) {
    if (e instanceof IntegrationError && [401, 403].includes(e.status)) {
      setAgent(null);
      setStatus("login");
      return;
    }
    warn(e instanceof Error ? e.message : "Request failed");
  }
  useEffect(() => {
    let alive = true;
    requestIntegration(workspace, undefined, true)
      .then((data) => {
        if (alive) {
          setAgent(data.connection);
          setLast(data.lastWebhook || "");
          setStatus("ready");
        }
      })
      .catch((e) => {
        if (alive) {
          setStatus("error");
          failed(e);
        }
      });
    return () => {
      alive = false;
    };
  }, [workspace]);
  async function run(action: string, data?: FormData) {
    setBusy(true);
    warn("");
    say("");
    try {
      if (action === "login") {
        const r = await fetch("/api/crm?workspace=" + workspace.toLowerCase(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: "login",
            role: "support",
            code: data?.get("code"),
          }),
        });
        if (!r.ok) throw Error("Check your workspace access code.");
        localStorage.setItem("bolna-mode", workspace);
      }
      if (action === "url" || action === "header") {
        const value =
          action === "url"
            ? url
            : (await requestIntegration(workspace, { action })).secret;
        if (!value) throw Error("Webhook secret unavailable.");
        await navigator.clipboard.writeText(value);
        say(action === "url" ? "Webhook URL copied" : "Webhook secret copied");
        return;
      }
      const result = await requestIntegration(
        workspace,
        action === "login"
          ? undefined
          : { action, ...(data ? Object.fromEntries(data) : {}) },
      );
      setAgent(result.connection);
      setInvalid(false);
      if (result.connection) {
        const activity = await requestIntegration(
          workspace,
          undefined,
          true,
        ).catch(() => null);
        setLast(activity?.lastWebhook || "");
      } else setLast("");
      setStatus("ready");
      edit(false);
      ask(false);
      localStorage.setItem("bolna-mode", workspace);
      say(
        (
          {
            connect: "Agent verified and saved",
            disconnect: "Agent disconnected",
            test: "Connection verified",
          } as Record<string, string>
        )[action] || "",
      );
    } catch (e) {
      if (action === "test") setInvalid(true);
      failed(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid gap-5 items-start lg:grid-cols-[1.1fr_1fr]">
      <section className="panel p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="rounded-xl p-2 bg-blue-50 text-primary">
            <WaveformIcon size={25} weight="bold" />
          </span>
          <h2>Bolna Voice AI</h2>
          {status === "ready" && (
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                await fetch("/api/crm", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ kind: "logout" }),
                });
                location.reload();
              }}
            >
              Sign out of Support
            </Button>
          )}
          <span
            className={
              "ml-auto text-xs rounded-md px-2 py-1 " +
              (agent && !invalid
                ? "text-emerald-800 bg-emerald-50"
                : "text-slate-600 bg-slate-100")
            }
          >
            {agent
              ? invalid
                ? "Check connection"
                : "Connected"
              : status === "login"
                ? "Sign in required"
                : status === "ready"
                  ? "Not connected"
                  : status === "loading"
                    ? "Checking"
                    : "Unavailable"}
          </span>
        </div>
        {status === "login" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run("login", new FormData(e.currentTarget));
            }}
          >
            <label>
              Bolna Support · {workspace} access code
              <Input
                name="code"
                type="password"
                required
                autoComplete="current-password"
              />
            </label>
            <Button disabled={busy}>Sign in</Button>
          </form>
        ) : status !== "ready" ? (
          <p>
            {status === "loading"
              ? "Checking connection…"
              : "Connection unavailable"}
          </p>
        ) : (
          <>
            {agent && !replace ? (
              <div className="space-y-4">
                <dl className="grid gap-4 sm:grid-cols-2 break-all">
                  <div>
                    <dt>Agent</dt>
                    <dd>{agent.name}</dd>
                  </div>
                  <div>
                    <dt>Caller</dt>
                    <dd>{agent.from || "Bolna default"}</dd>
                  </div>
                  <div>
                    <dt>Agent ID</dt>
                    <dd className="font-mono text-xs">{agent.agentId}</dd>
                  </div>
                  <div>
                    <dt>Verified</dt>
                    <dd>
                      {new Date(agent.verified).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })}{" "}
                      IST
                    </dd>
                  </div>
                </dl>
                {confirm ? (
                  <div className="space-y-3">
                    <p>
                      Remove this connection for everyone in {workspace}? Call
                      history will stay in the CRM.
                    </p>
                    <div className="flex gap-2">
                      <Button disabled={busy} onClick={() => run("disconnect")}>
                        Confirm disconnect
                      </Button>
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() => ask(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Button disabled={busy} onClick={() => run("test")}>
                      Test connection
                    </Button>
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => edit(true)}
                    >
                      Edit connection
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-red-700"
                      disabled={busy}
                      onClick={() => ask(true)}
                    >
                      Disconnect
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <form
                autoComplete="off"
                onSubmit={(e) => {
                  e.preventDefault();
                  run("connect", new FormData(e.currentTarget));
                }}
              >
                <label>
                  Agent ID
                  <Input
                    required
                    name="agentId"
                    spellCheck={false}
                    defaultValue={agent?.agentId}
                    placeholder="Paste your Bolna Agent ID"
                  />
                </label>
                <label>
                  API key
                  <Input
                    required
                    type="password"
                    autoComplete="new-password"
                    name="key"
                    placeholder="Paste your Bolna API key"
                  />
                </label>
                <label>
                  Caller number (optional)
                  <Input
                    name="from"
                    defaultValue={agent?.from}
                    type="tel"
                    placeholder="Leave blank for Bolna’s default number"
                  />
                </label>
                <p className="text-muted-foreground text-sm mb-4">
                  Only Bolna Support can change this connection. Property
                  developers can place calls.
                </p>
                <div className="flex gap-2">
                  <Button disabled={busy}>
                    <PlugsConnectedIcon />
                    {busy
                      ? "Checking…"
                      : agent
                        ? "Verify and replace"
                        : "Verify and connect"}
                  </Button>
                  {agent && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => edit(false)}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </form>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        {message && (
          <p role="status" className="text-emerald-700">
            {message}
          </p>
        )}
      </section>
      <section className="panel p-5 sm:p-6 space-y-4">
        <h2>Call updates</h2>
        {status !== "ready" ? (
          <p>Sign in as Bolna Support to manage webhooks.</p>
        ) : (
          <>
            {agent && (
              <p className="text-sm text-muted-foreground">
                {last
                  ? "Last webhook · " +
                    new Date(last).toLocaleString("en-IN", {
                      timeZone: "Asia/Kolkata",
                    }) +
                    " IST"
                  : "No webhook recorded for this agent yet"}
              </p>
            )}
            <p>
              In Bolna, open Agent Studio → Extractions. Enable Call Summary and
              send all statuses to this webhook.
            </p>
            <code className="block bg-slate-50 text-xs break-all p-3 rounded-md">
              {url}
            </code>
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={busy}
                size="sm"
                variant="outline"
                onClick={() => run("url")}
              >
                <CopyIcon />
                Copy URL
              </Button>
              <Button
                disabled={busy || status !== "ready"}
                size="sm"
                variant="outline"
                onClick={() => run("header")}
              >
                <CopyIcon />
                Copy webhook secret
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Set the X-Webhook-Secret header in Bolna with the copied secret.
              Keep the API key separate.
            </p>
            <div className="border-t pt-4">
              <Link
                className="text-blue-700 font-medium"
                href={"/api" + suffix}
              >
                Agent brief and extraction fields →
              </Link>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
