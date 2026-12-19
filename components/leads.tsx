import { WaveformIcon } from "@phosphor-icons/react/Waveform";
import { ArrowDownIcon } from "@phosphor-icons/react/ArrowDown";
import { ArrowUpIcon } from "@phosphor-icons/react/ArrowUp";
import { CaretUpDownIcon } from "@phosphor-icons/react/CaretUpDown";
import { CaretRightIcon } from "@phosphor-icons/react/CaretRight";
import { FireIcon } from "@phosphor-icons/react/Fire";
import { SunIcon } from "@phosphor-icons/react/Sun";
import { SnowflakeIcon } from "@phosphor-icons/react/Snowflake";
import { ClockIcon } from "@phosphor-icons/react/Clock";
import { useState } from "react";
import {
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  flexRender,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";

import { contextGroups, readiness, type Lead } from "@/lib/leads";
import { pending, ist } from "@/lib/demo";
import { Button } from "./ui/button";
export const fmt = (d: string) =>
  d
    ? new Date(d + "+05:30").toLocaleString("en-US", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      })
    : "Unscheduled";
export const contact = (phone: string) =>
  phone.replace(/^(\+91)(\d{5})(\d{5})$/, "$1 $2 $3");
export function Person({ l }: { l: Lead }) {
  const initials = l.name
    .split(" ")
    .map((x) => x[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span className="person">
      <span className={"avatar av" + (l.name.charCodeAt(0) % 6)}>
        {l.name.startsWith("+") ? "#" : initials}
      </span>
      <span>
        <strong>{l.name}</strong>
        <small>{contact(l.phone) || "Browser call"}</small>
      </span>
    </span>
  );
}
export function Score({ value }: { value: string }) {
  const Icon =
    value === "Hot"
      ? FireIcon
      : value === "Warm"
        ? SunIcon
        : value === "Cold"
          ? SnowflakeIcon
          : null;
  if (value === "Dead") return <span className="muted">Dead</span>;
  return Icon ? (
    <span className={"score " + value}>
      <Icon weight="fill" size={14} />
      {value}
    </span>
  ) : (
    <span className="muted">·</span>
  );
}
function age(l: Lead) {
  if (!l.calls.length) return "·";
  const mins = Math.floor((Date.now() - Date.parse(l.calls[0].at)) / 60000);
  return mins < 1
    ? "Just now"
    : mins < 60
      ? mins + "m ago"
      : mins < 1440
        ? Math.floor(mins / 60) + "h ago"
        : Math.floor(mins / 1440) + "d ago";
}
export function Leads({
  rows,
  view,
  group,
  open,
}: {
  rows: Lead[];
  view: string;
  group: string;
  open: (l: Lead) => void;
}) {
  const [sorting, set] = useState<SortingState>([]);
  const cols: ColumnDef<Lead>[] = [
    {
      header: "Lead",
      accessorKey: "name",
      cell: (c) => <Person l={c.row.original} />,
    },
    {
      header: "Preference",
      accessorKey: "config",
      cell: ({ row: { original: l } }) => (
        <>
          {l.config || "·"}
          <small>
            {l.location}
            {l.sqft ? " · " + l.sqft + " ft²" : ""}
          </small>
        </>
      ),
    },
    {
      header: "Budget",
      accessorKey: "budget",
      cell: (c) => (
        <>
          <span>{c.row.original.budget || c.row.original.fit || "·"}</span>
          <small>{c.row.original.budget && c.row.original.fit}</small>
        </>
      ),
      enableSorting: false,
    },
    {
      header: "Score",
      accessorKey: "score",
      cell: (c) => <Score value={c.row.original.score} />,
    },
  ];
  if (view === "Site visits")
    cols.push({ header: "Visit time", accessorKey: "visit" });
  else if (view === "Follow-ups")
    cols.push({
      header: "Action",
      accessorFn: (l) => l.task.action,
      cell: ({ row: { original: l } }) => (
        <>
          {l.task.action}
          <small>{l.task.reason}</small>
        </>
      ),
    });
  else
    cols.push({
      header: "Outcome",
      accessorKey: "outcome",
      cell: ({ row: { original: l } }) => (
        <>
          <span className="outcome">{l.outcome}</span>
          {view === "Overview" && (
            <small>{l.visit || (pending(l) ? fmt(l.task.due) : "")}</small>
          )}
        </>
      ),
    });
  if (view === "Leads" || view === "Follow-ups")
    cols.push({
      header: "Follow-up",
      accessorFn: (l) => l.task.due,
      cell: ({ row: { original: l } }) =>
        pending(l) ? (
          <span
            className={
              "inline-flex items-center gap-1 " +
              (l.task.due && l.task.due < ist() ? "late" : "")
            }
          >
            <ClockIcon size={14} />
            {fmt(l.task.due)}
          </span>
        ) : l.task.action ? (
          l.task.state
        ) : (
          "·"
        ),
    });
  if (view === "Leads") {
    cols.splice(1, 0, {
      header: "Persona",
      cell: (c) => (
        <>
          {c.getValue<string>()}
          <small>{c.row.original.persona?.occupation}</small>
        </>
      ),
      accessorFn: (l) =>
        [l.persona?.gender, l.persona?.age].filter(Boolean).join(" · ") || "·",
    });
    cols.push(
      {
        header: "Intent",
        accessorFn: (l) => readiness(l).points,
        cell: (c) =>
          readiness(c.row.original).blocked
            ? "Closed"
            : c.getValue<number>() + "/100",
      },
      { header: "Objection", accessorFn: (l) => l.objection || "·" },
      { header: "Language", accessorFn: (l) => l.language || "·" },
      { header: "Calls", accessorFn: (l) => l.calls.length },
    );
  }
  cols.push({
    header: "Last call",
    accessorFn: (l) => l.calls[0]?.at || "",
    cell: (c) => (
      <span className="muted inline-flex items-center gap-1">
        {c.row.original.calls[0]?.recording && (
          <WaveformIcon
            size={15}
            className="text-primary"
            aria-label="Recording available"
          />
        )}
        {age(c.row.original)}
      </span>
    ),
  });
  if (view === "Leads" && group !== "Summary") {
    const keys = contextGroups[group as keyof typeof contextGroups];
    cols.splice(
      1,
      cols.length - 1,
      ...keys.map((key): ColumnDef<Lead> => ({
        header: key,
        accessorFn: (l) => {
          const v = l.context?.[key];
          return v && /^\d+(\.\d+)?$/.test(v) ? Number(v) : v || undefined;
        },
        sortUndefined: "last",
        cell: (c) => c.getValue<string | number>() ?? "·",
      })),
    );
  }
  const table = useReactTable({
    data: rows,
    columns: cols,
    state: { sorting },
    onSortingChange: set,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  const [page, move] = useState(0);
  const all = table.getRowModel().rows;
  const size = view === "Overview" ? 10 : 20;
  const index = Math.min(page, Math.max(0, Math.ceil(all.length / size) - 1));
  return (
    <>
      <div className="overflow-x-auto">
        <table
          data-view={view}
          className={view === "Leads" && group !== "Summary" ? "wide-data" : ""}
        >
          <thead>
            <tr>
              {table.getHeaderGroups()[0].headers.map((h) => {
                const I =
                  h.column.getIsSorted() === "asc"
                    ? ArrowUpIcon
                    : h.column.getIsSorted() === "desc"
                      ? ArrowDownIcon
                      : CaretUpDownIcon;
                return (
                  <th key={h.id}>
                    <button
                      disabled={!h.column.getCanSort()}
                      onClick={h.column.getToggleSortingHandler()}
                    >
                      {flexRender(h.column.columnDef.header, h.getContext())}
                      {h.column.getCanSort() && <I size={12} />}
                    </button>
                  </th>
                );
              })}
              <th />
            </tr>
          </thead>
          <tbody>
            {all.slice(index * size, index * size + size).map((r) => (
              <tr key={r.original.id} onClick={() => open(r.original)}>
                {r.getVisibleCells().map((c, i) => (
                  <td key={c.id}>
                    {i === 0 ? (
                      <button
                        className="text-left"
                        onClick={(e) => {
                          e.stopPropagation();
                          open(r.original);
                        }}
                      >
                        {flexRender(c.column.columnDef.cell, c.getContext())}
                      </button>
                    ) : (
                      flexRender(c.column.columnDef.cell, c.getContext())
                    )}
                  </td>
                ))}
                <td>
                  <CaretRightIcon size={16} color="#9198a5" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!all.length && <div className="empty">No matching leads</div>}
      {view !== "Overview" && all.length > size && (
        <div className="flex justify-end gap-3 items-center p-3">
          Page {index + 1} of {Math.ceil(all.length / size)}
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
            disabled={(index + 1) * size >= all.length}
            onClick={() => move(index + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </>
  );
}
