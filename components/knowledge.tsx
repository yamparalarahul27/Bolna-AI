import { useEffect, useState } from "react";
import { BookOpenIcon } from "@phosphor-icons/react/BookOpen";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import type { Answer } from "@/lib/knowledge";
import { questionKey, type Lead } from "@/lib/leads";

export function Knowledge({
  workspace,
  leads,
  compact = false,
}: {
  workspace: string;
  leads: Lead[];
  compact?: boolean;
}) {
  const [answers, set] = useState<Answer[]>([]),
    [edit, choose] = useState<{ question: string; prior?: Answer }>(),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [loaded, ready] = useState(false),
    [msg, say] = useState("");
  const url = "/api/knowledge?workspace=" + workspace.toLowerCase();
  const gaps = new Map<string, string>();
  for (const l of leads)
    for (const c of l.calls)
      for (const line of c.unanswered?.split(/\n/) || []) {
        const q = line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim();
        if (
          q &&
          !answers.some((a) => questionKey(a.question) === questionKey(q))
        )
          gaps.set(questionKey(q), q);
      }
  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { cache: "no-store", signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        set(await r.json());
        ready(true);
      })
      .catch(() => {
        if (!controller.signal.aborted) warn("Could not load project answers.");
      });
    return () => controller.abort();
  }, [url]);
  async function save(question: string, answer: string) {
    wait(true);
    warn("");
    say("");
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          answer,
          updated: edit?.prior?.updated,
        }),
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.error);
      set(data);
      choose(undefined);
      say(answer ? "Published for future CRM calls" : "Answer withdrawn");
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  if (compact && !gaps.size && !msg && !edit) return null;
  return (
    <section className="panel mb-5 p-5 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="flex items-center gap-2">
          <BookOpenIcon size={20} className="text-primary" />{" "}
          {compact ? "Unanswered questions" : "Mantri Energia"}
        </h2>
        {!compact && (
          <Button
            disabled={!loaded || busy}
            onClick={() => {
              choose({ question: "" });
              say("");
            }}
          >
            Add answer
          </Button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {msg && (
        <p className="text-emerald-700 text-sm" role="status">
          {msg}
        </p>
      )}
      {edit && (
        <form
          key={edit.question}
          className="rounded-xl border bg-slate-50 p-4 max-w-3xl"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            save(String(f.get("question")), String(f.get("answer")).trim());
          }}
        >
          <label>
            Question
            <Input
              name="question"
              required
              maxLength={300}
              defaultValue={edit.question}
              readOnly={!!edit.prior}
              className="bg-white mt-2"
            />
          </label>
          <label>
            Verified answer
            <textarea
              name="answer"
              required
              maxLength={800}
              defaultValue={edit.prior?.answer}
              className="block w-full rounded-md border p-3 mt-2 bg-white min-h-24"
              placeholder="Use only verified property details. Leave out buyer information."
            />
          </label>
          <p className="text-sm mb-3 text-muted-foreground">
            Shared with all future Mantri Energia callers in {workspace}.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy}>Publish answer</Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => choose(undefined)}
            >
              Cancel
            </Button>
            {edit.prior && (
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={() => save(edit.question, "")}
              >
                Withdraw answer
              </Button>
            )}
          </div>
        </form>
      )}
      {loaded && (
        <>
          {!compact && <h3>Unanswered · {gaps.size}</h3>}
          {!compact && !gaps.size && (
            <p className="text-muted-foreground text-sm">
              No unanswered questions
            </p>
          )}
          {[...gaps.values()].map((q) => (
            <div
              key={q}
              className="flex items-center justify-between gap-3 border-t pt-3"
            >
              <p className="text-sm">{q}</p>
              <Button
                disabled={busy}
                size="sm"
                variant="outline"
                onClick={() => {
                  choose({ question: q });
                  say("");
                }}
              >
                Answer
              </Button>
            </div>
          ))}
          {!compact && (
            <>
              <h3>Published · {answers.length}</h3>
              {answers.map((a) => (
                <div
                  className="flex justify-between items-start gap-3 border-t pt-3"
                  key={a.question}
                >
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <strong>{a.question}</strong>
                    <p className="text-sm mt-1 text-muted-foreground">
                      {a.answer}
                    </p>
                  </div>
                  <Button
                    disabled={busy}
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      choose({ question: a.question, prior: a });
                      say("");
                    }}
                  >
                    Edit
                  </Button>
                </div>
              ))}
            </>
          )}
        </>
      )}
    </section>
  );
}
