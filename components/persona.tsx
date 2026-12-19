import { PencilSimpleIcon } from "@phosphor-icons/react/PencilSimple";
import { useState } from "react";

import { persona, type Persona, type Lead } from "@/lib/leads";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

export function readPersona(f: FormData) {
  return persona.parse({
    occupation: String(f.get("occupation") || "").trim() || undefined,
    age: f.get("age") ? Number(f.get("age")) : undefined,
    gender: f.get("gender") || undefined,
    voice: f.get("voice") || undefined,
  });
}
export function PersonaFields({ value }: { value?: Persona }) {
  return (
    <>
      <div className="grid grid-cols-[1fr_1.6fr_1.6fr] gap-2">
        <label>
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
          <label key={k}>
            {k === "gender" ? "Gender" : "Agent voice"}
            <select
              name={k}
              aria-label={k === "gender" ? "Gender" : "Agent voice"}
              defaultValue={value?.[k] || ""}
              className="block mt-1.5 h-9 w-full rounded-md border bg-white px-1 text-sm"
            >
              <option value="">{k === "gender" ? "Unknown" : "Any"}</option>
              {persona.shape[k].unwrap().options.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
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
