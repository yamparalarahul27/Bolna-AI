import { valid, allowed, support } from "@/lib/access";
import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { persona, task, validDate, emptyTask, type Lead } from "@/lib/leads";
import { z } from "zod";
const err = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
const data = (rows: Lead[]) =>
  NextResponse.json(rows, {
    headers: { "Cache-Control": "private, no-store" },
  });
export async function GET(req: NextRequest) {
  if (!allowed(req)) return err("Enter the team access code.", 401);
  return data((await store(req)).rows);
}
const input = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("identify"),
    id: z.string(),
    updated: z.string(),
    name: z.string().trim().min(1).max(100),
  }),
  z.object({
    kind: z.literal("persona"),
    id: z.string(),
    updated: z.string(),
    persona,
  }),
  z.object({
    kind: z.literal("create"),
    persona: persona.optional(),
    name: z.string().trim().min(1).max(100),
    phone: z.string().regex(/^\+\d{8,15}$/),
    location: z.string().max(150),
    budget: z.string().max(60),
    config: z.string().max(40),
  }),
  z.object({
    kind: z.literal("update"),
    id: z.string(),
    updated: z.string(),
    task,
  }),
]);
export async function POST(req: NextRequest) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return err("JSON required", 415);
  const body = await req.json().catch(() => null);
  if (body?.kind === "login" || body?.kind === "logout") {
    const login = body.kind === "login";
    if (
      login &&
      (typeof body.code !== "string" ||
        !(body.role === "support"
          ? support(req, body.code)
          : valid(req, body.code)))
    )
      return err("Incorrect access code.", 401);
    const res = NextResponse.json({ ok: true });
    res.cookies.set("crm", login ? body.code : "", {
      httpOnly: true,
      sameSite: "strict",
      secure: !!process.env.VERCEL,
      maxAge: login ? 43200 : 0,
      path: "/",
    });
    return res;
  }
  if (!allowed(req)) return err("Sign in again", 401);
  const parsed = input.safeParse(body);
  if (!parsed.success)
    return err("Check your inputs and include the country code.");
  const change = parsed.data;
  const { rows, result } = await store(req, (list) => {
    const updated = new Date().toISOString();
    if (change.kind === "create") {
      if (list.some((x) => x.id === change.phone))
        return "Phone number already exists";
      const { name, phone, location, config, budget } = change;
      list.unshift({
        persona: change.persona,
        name,
        phone,
        id: phone,
        location,
        config,
        budget,
        updated,
        task: emptyTask,
        calls: [],
        objection: "",
        timeline: "",
        visit: "",
        score: "Unknown",
        outcome: "New lead",
      });
    } else {
      const lead = list.find((x) => x.id === change.id);
      if (!lead || lead.updated !== change.updated)
        return "Lead has changed. Reopen it and try again.";
      if (lead.outcome === "Do not contact") return "This person opted out.";
      if (change.kind === "identify") {
        if (lead.name !== lead.phone) return "This lead already has a name.";
        lead.name = change.name;
        lead.updated = updated;
        return "accepted";
      }
      if (change.kind === "persona") {
        lead.persona = change.persona;
        lead.updated = updated;
        return "accepted";
      }
      if (change.task.state === "Scheduled" && !validDate(change.task.due))
        return "Choose a valid date and time.";
      lead.task = change.task;
      lead.updated = updated;
    }
    return "accepted";
  });
  return result === "accepted"
    ? data(rows)
    : err(result || "Unable to save", 409);
}
