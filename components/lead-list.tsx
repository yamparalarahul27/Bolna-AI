import { useEffect, useRef, useState } from "react";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/MagnifyingGlass";
import { CaretRightIcon } from "@phosphor-icons/react/CaretRight";
import type { Lead } from "@/lib/leads";
import { Person } from "./leads";
import { Input } from "./ui/input";

export function LeadList({
  leads,
  active,
  open,
}: {
  leads: Lead[];
  active: string;
  open: (lead: Lead) => void;
}) {
  const [query, search] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const term = query.trim().toLowerCase();
  const digits = term.replace(/\D/g, "");
  const matches = leads.filter(
    (l) =>
      l.name.toLowerCase().includes(term) ||
      (digits && l.phone.includes(digits)),
  );
  useEffect(() => {
    const box = list.current;
    const current = box?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!box || !current) return;
    const row = current.getBoundingClientRect(),
      bounds = box.getBoundingClientRect();
    if (row.top < bounds.top || row.bottom > bounds.bottom)
      box.scrollTop += row.top - bounds.top;
    if (row.left < bounds.left || row.right > bounds.right)
      box.scrollLeft += row.left - bounds.left;
  }, [active, query]);
  return (
    <aside aria-label="Lead list" className="panel md:sticky md:top-4">
      <div className="flex items-center justify-between gap-2 p-3 md:block md:p-4">
        <h2 className="flex items-center gap-2">
          Leads{" "}
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600">
            {matches.length}
          </span>
        </h2>
        <div className="relative min-w-0 md:mt-3">
          <MagnifyingGlassIcon
            size={16}
            className="pointer-events-none absolute top-2.5 left-3 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="Search leads"
            placeholder="Name or phone"
            className="pl-9"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              list.current?.scrollTo(0, 0);
            }}
          />
        </div>
      </div>
      <div
        ref={list}
        className="flex overflow-auto border-t md:block md:max-h-[calc(100dvh-145px)] md:overscroll-contain"
      >
        {matches.map((l) => (
          <button
            type="button"
            key={l.id}
            aria-current={active === l.id}
            onClick={() => {
              if (l.id !== active) open(l);
              window.scrollTo(0, 0);
            }}
            className="flex shrink-0 items-center justify-between gap-2 border-l-[3px] border-l-transparent px-3 py-3 transition-colors hover:bg-slate-50 aria-current:border-l-primary aria-current:bg-blue-50 aria-current:text-primary md:w-full md:not-last:border-b md:py-4 focus-visible:-outline-offset-2"
          >
            <Person l={l} />
            {l.id === active && (
              <CaretRightIcon
                size={16}
                weight="bold"
                className="hidden shrink-0 md:block"
              />
            )}
          </button>
        ))}
        {!matches.length && (
          <p className="p-4 text-sm text-muted-foreground">No matching leads</p>
        )}
      </div>
    </aside>
  );
}
