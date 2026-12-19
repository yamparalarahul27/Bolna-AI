import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { PencilSimpleIcon } from "@phosphor-icons/react/PencilSimple";
import { useState } from "react";

import { persona, type Persona, type Lead } from "@/lib/leads";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

export function readPersona(f: FormData) {
  const optional = (key: string) =>
    f.get(key) === "unset" ? undefined : f.get(key) || undefined;
  return persona.parse({
    occupation: String(f.get("occupation") || "").trim() || undefined,
    age: f.get("age") ? Number(f.get("age")) : undefined,
    gender: optional("gender"),
    voice: optional("voice"),
  });
}
export function PersonaFields({ value }: { value?: Persona }) {
  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-[1fr_1.6fr_1.6fr] gap-2">
        <label className="col-span-2 sm:col-span-1">
          Age
          <Input
            name="age"
            type="number"
            min={18}
            max={120}
            defaultValue={value?.age}
            placeholder="Years"
          />
        </label>
        {(["gender", "voice"] as const).map((k) => (
          <div key={k} className="min-w-0 mb-4">
            <label htmlFor={"persona-" + k} className="mb-1.5">
              {k === "gender" ? "Gender" : "Agent voice"}
            </label>
            <Select name={k} defaultValue={value?.[k] || "unset"}>
              <SelectTrigger
                id={"persona-" + k}
                className="w-full gap-1 px-2 font-normal"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unset">
                  {k === "gender" ? "Unknown" : "Any"}
                </SelectItem>
                {persona.shape[k].unwrap().options.map((v) => (
                  <SelectItem key={v} value={v}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>
      <label>
        Occupation
        <Input
          name="occupation"
          maxLength={80}
          defaultValue={value?.occupation}
          placeholder="Optional"
        />
      </label>
    </>
  );
}
export function PersonaCard({
  lead,
  save,
}: {
  lead: Lead;
  save: (value: Persona, updated: string) => Promise<void>;
}) {
  const [editing, edit] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const p = lead.persona;
  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h3>Buyer persona</h3>
        {!editing && lead.outcome !== "Do not contact" && (
          <Button variant="ghost" size="sm" onClick={() => edit(lead.updated)}>
            <PencilSimpleIcon />
            Edit persona
          </Button>
        )}
      </div>
      {editing ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            wait(true);
            warn("");
            try {
              await save(readPersona(new FormData(e.currentTarget)), editing);
              edit("");
            } catch (e) {
              warn((e as Error).message);
            } finally {
              wait(false);
            }
          }}
        >
          <PersonaFields value={p} />
          {error && <p role="alert">{error}</p>}
          <Button disabled={busy} size="sm">
            Save persona
          </Button>
          <Button
            variant="ghost"
            type="button"
            size="sm"
            onClick={() => {
              edit("");
              warn("");
            }}
          >
            Cancel
          </Button>
        </form>
      ) : (
        <dl className="grid grid-cols-3 gap-2">
          <div>
            <dt>Age</dt>
            <dd>{p?.age || "Unknown"}</dd>
          </div>
          <div>
            <dt>Gender</dt>
            <dd>{p?.gender || "Unknown"}</dd>
          </div>
          <div>
            <dt>Agent voice</dt>
            <dd>{p?.voice || "Any"}</dd>
          </div>
          <div className="col-span-3">
            <dt>Occupation</dt>
            <dd>{p?.occupation || "Unknown"}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}
