import { useEffect, useRef, useState } from "react";
import { LinkIcon } from "@phosphor-icons/react/Link";
import { Button } from "./ui/button";
import type { Lead } from "@/lib/leads";

export function linkedCall() {
  const params = new URLSearchParams(location.search);
  const id = params.get("call");
  if (!id) return;
  return {
    id,
    mode: params.get("workspace") === "sandbox" ? "Sandbox" : "Master",
  };
}
export function useCallLink(
  mode: string,
  sync: string,
  rows: Lead[],
  show: (lead: Lead, id: string) => void,
  missing: () => void,
) {
  const handled = useRef(false);
  useEffect(() => {
    if (handled.current || sync !== "Live") return;
    const target = linkedCall();
    if (!target || mode !== target.mode) return;
    handled.current = true;
    const owner = rows.find((l) => l.calls.some((c) => c.id === target.id));
    if (owner) show(owner, target.id);
    else missing();
    history.replaceState(history.state, "", location.pathname);
  }, [mode, sync, rows, show, missing]);
}
export function CopyCallLink({
  workspace,
  id,
}: {
  workspace: string;
  id: string;
}) {
  const [state, set] = useState("Copy call link");
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={async () => {
        const url = new URL("/", location.origin);
        url.searchParams.set("workspace", workspace.toLowerCase());
        url.searchParams.set("call", id);
        try {
          await navigator.clipboard.writeText(url.href);
          set("Link copied");
        } catch {
          set("Copy failed");
        }
        setTimeout(() => set("Copy call link"), 2500);
      }}
    >
      <LinkIcon />
      {state}
    </Button>
  );
}
