import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { DownloadSimpleIcon } from "@phosphor-icons/react/DownloadSimple";
import { contextGroups, type Lead } from "@/lib/leads";
import { csv, leadRows } from "@/lib/export";
import { Button } from "./ui/button";

export function Dataset({
  rows,
  group,
  change,
}: {
  rows: Lead[];
  group: string;
  change: (v: string) => void;
}) {
  return (
    <div className="flex gap-2 items-center">
      <Select value={group} onValueChange={change}>
        <SelectTrigger
          size="sm"
          aria-label="Column group"
          className="w-40 font-medium"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {["Summary", ...Object.keys(contextGroups)].map((g) => (
            <SelectItem value={g} key={g}>
              {g}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        size="sm"
        variant="outline"
        disabled={!rows.length}
        onClick={() => {
          const url = URL.createObjectURL(
            new Blob(["\uFEFF", csv(leadRows(rows))], {
              type: "text/csv;charset=utf-8",
            }),
          );
          const link = document.createElement("a");
          link.href = url;
          link.download = "crm-leads-" + rows.length + ".csv";
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        }}
      >
        <DownloadSimpleIcon />
        CSV ({rows.length})
      </Button>
    </div>
  );
}
export function ContextDetails({ lead }: { lead: Lead }) {
  return (
    <>
      {Object.entries(contextGroups).map(([label, keys]) => {
        const available = keys.filter((key) => lead.context?.[key]);
        if (!available.length) return null;
        return (
          <details key={label} className="border-t pt-3">
            <summary className="text-sm font-semibold cursor-pointer">
              {label} · {available.length}
            </summary>
            <dl className="grid grid-cols-2 gap-4 mt-3">
              {available.map((key) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{lead.context?.[key]}</dd>
                </div>
              ))}
            </dl>
          </details>
        );
      })}
    </>
  );
}
