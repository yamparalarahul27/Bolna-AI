import Link from "next/link";
import { useEffect, useState } from "react";
import { PhoneCallIcon } from "@phosphor-icons/react/PhoneCall";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "./ui/dialog";
import { activeCall, callContext, type Lead } from "@/lib/leads";
import { requestIntegration, type ConnectedAgent } from "@/lib/integration";
import { contact } from "./leads";
export function AiCall({ lead, workspace }: { lead: Lead; workspace: string }) {
  const [open, show] = useState(false),
    [agent, set] = useState<ConnectedAgent | null>(null),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [notice, say] = useState(""),
    [reviewed, review] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => say(""), 4500);
    return () => clearTimeout(timer);
  }, [notice]);
  const preview = workspace === "Demo";
  const link =
    "/integrations?workspace=" + (preview ? "master" : workspace.toLowerCase());
  const blocked =
    !callContext(lead) || (!preview && lead.phone.startsWith("+91000"));
  const pending = lead.calls.some(activeCall);
  async function prepare() {
    show(true);
    warn("");
    say("");
    set(null);
    review(lead.updated);
    if (preview) return;
    wait(true);
    try {
      set((await requestIntegration(workspace)).connection);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  async function start() {
    if (!agent || busy || blocked || pending || reviewed !== lead.updated)
      return;
    wait(true);
    warn("");
    try {
      const result = await requestIntegration(workspace, {
        action: "call",
        id: lead.id,
        updated: reviewed,
        revision: agent.revision,
        confirmed: true,
      });
      if (!result.execution) throw Error();
      say("Call queued with Bolna");
      show(false);
    } catch (e) {
      warn(
        e instanceof Error && e.message
          ? e.message
          : "Check Bolna before retrying.",
      );
      review("");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="sm:ml-auto flex flex-wrap gap-2 items-center">
      {notice && !pending && <small role="status">{notice}</small>}
      <Button disabled={blocked || pending || busy} onClick={prepare}>
        <PhoneCallIcon />
        {pending
          ? "Call pending"
          : blocked
            ? "Calling unavailable"
            : "Call with AI"}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!busy) show(v);
        }}
      >
        <DialogContent className="sm:max-w-[430px]">
          <DialogTitle>Call with AI</DialogTitle>
          <DialogDescription>
            {preview
              ? "Demo buyers are fictional. Connect an agent and add a buyer in a private workspace."
              : workspace + " · " + lead.name + " · " + contact(lead.phone)}
          </DialogDescription>
          {agent ? (
            <>
              <dl className="grid gap-3">
                <div>
                  <dt>Agent</dt>
                  <dd>{agent.name}</dd>
                </div>
                <div>
                  <dt>From</dt>
                  <dd>{agent.from || "Bolna default"}</dd>
                </div>
                <div>
                  <dt>Customer data</dt>
                  <dd>
                    Mantri Energia brief, buyer preferences and prior call notes
                  </dd>
                </div>
              </dl>
              <p className="text-sm">
                This starts a real call now, including in Sandbox. Bolna charges
                may apply. Confirm you have permission to call this buyer.
              </p>
              {reviewed && reviewed !== lead.updated && (
                <p role="alert">Buyer details changed. Reopen to review.</p>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => show(false)}
                >
                  Cancel
                </Button>
                <Button
                  disabled={
                    busy || blocked || pending || lead.updated !== reviewed
                  }
                  onClick={start}
                >
                  {busy ? "Calling…" : "Confirm call"}
                </Button>
              </div>
            </>
          ) : busy ? (
            <p>Checking connection…</p>
          ) : (
            <Button asChild>
              <Link href={link}>Open integrations</Link>
            </Button>
          )}
          {error && <p role="alert">{error}</p>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
export function RefreshCall({
  workspace,
  id,
  execution,
}: {
  workspace: string;
  id: string;
  execution: string;
}) {
  const [state, set] = useState("");
  async function refresh() {
    set("Refreshing…");
    try {
      const { result } = await requestIntegration(workspace, {
        action: "refresh",
        id,
        execution,
      });
      set(
        result === "duplicate"
          ? "No new updates"
          : result === "invalid" || result === "ignored"
            ? "No usable update"
            : "Call updated",
      );
    } catch (e) {
      set((e as Error).message);
    }
  }
  return (
    <div className="flex gap-2 items-center">
      <Button
        size="sm"
        variant="outline"
        onClick={refresh}
        disabled={state === "Refreshing…"}
      >
        Refresh call
      </Button>
      <small role="status">{state}</small>
    </div>
  );
}
