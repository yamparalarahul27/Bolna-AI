import { agentContext } from "@/lib/knowledge";
import type { NextRequest } from "next/server";
import { allowed, support } from "@/lib/access";
import { store, space } from "@/lib/store";
import { activeCall, callContext, ingest } from "@/lib/leads";
import {
  bolna,
  connection,
  credentials,
  publicInfo,
  saveConnection,
  verify,
  BolnaError,
} from "@/lib/bolna";

function reply(data: object, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
const fail = (error: string, status = 400) => reply({ error }, status);
async function handle(req: NextRequest) {
  if (
    !["master", "sandbox"].includes(
      req.nextUrl.searchParams.get("workspace") || "",
    )
  )
    return fail("Choose Master or Sandbox.");
  const admin = support(req);
  if (!admin && !allowed(req)) return fail("Sign in to this workspace.", 401);
  if (req.method === "GET") {
    if (!admin && req.nextUrl.searchParams.has("activity"))
      return fail("Bolna Support access required.", 403);
    const agent = await connection(req);
    const lastWebhook =
      agent && req.nextUrl.searchParams.has("activity")
        ? (await store(req)).rows
            .flatMap((l) => l.calls)
            .filter((c) => c.agent === agent.agentId && c.webhookAt)
            .map((c) => c.webhookAt)
            .sort()
            .at(-1)
        : undefined;
    return reply({ connection: publicInfo(agent), lastWebhook });
  }
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("Same-origin JSON required.", 403);
  const body = await req.json().catch(() => null);
  if (admin && ["refresh", "call"].includes(body?.action))
    return fail("Property Developer access required.", 403);
  if (!admin && !["refresh", "call"].includes(body?.action))
    return fail("Bolna Support access required.", 403);
  if (body?.action === "connect") {
    const parsed = credentials.safeParse(body);
    if (!parsed.success)
      return fail(
        "Enter the Agent ID, API key and an optional caller number with country code.",
      );
    const checked = await verify(parsed.data);
    await saveConnection(req, checked);
    return reply({ connection: publicInfo(checked) });
  }
  if (body?.action === "disconnect") {
    await saveConnection(req, null);
    return reply({ connection: null });
  }
  if (body?.action === "header") {
    const secret =
      space(req) === "master"
        ? process.env.WEBHOOK_SECRET
        : process.env.SANDBOX_WEBHOOK_SECRET;
    return secret
      ? reply({ secret })
      : fail("No webhook secret configured.", 503);
  }
  const agent = await connection(req);
  if (!agent) return fail("Connect an agent in Integrations first.", 409);
  if (body?.action === "test") {
    const checked = await verify(agent);
    return reply({
      connection: publicInfo({ ...checked, revision: agent.revision }),
    });
  }
  if (body?.action === "refresh") {
    const l = (await store(req)).rows.find((l) => l.id === body.id);
    const c = l?.calls.find(
      (c) => c.id === body.execution && c.agent === agent.agentId,
    );
    if (!c || !l || !/^[\w-]+$/.test(c.id))
      return fail("Call not found for this agent.", 404);
    const event = await bolna(agent.key, "/executions/" + c.id);
    if (event.id !== c.id || event.agent_id !== agent.agentId)
      return fail("Execution mismatch.", 409);
    const { result } = await store(req, (rows) => ingest(rows, event));
    return reply({ result });
  }
  if (body?.action !== "call" || body.confirmed !== true)
    return fail("Confirm the call first.");
  if (agent.revision !== body.revision)
    return fail("Agent changed. Review the call again.", 409);
  const started = new Date().toISOString();
  const reservation = await store(req, (rows) => {
    const l = rows.find((l) => l.id === body.id);
    if (!l || l.updated !== body.updated)
      return "Buyer changed. Reopen the profile.";
    if (
      !callContext(l) ||
      !/^\+[1-9]\d{7,14}$/.test(l.phone) ||
      l.phone.startsWith("+91000")
    )
      return "Voice calling is unavailable for this buyer.";
    if (
      l.calls.some(activeCall) ||
      (l.dialingAt && Date.now() - Date.parse(l.dialingAt) < 120000)
    )
      return "A call is already pending.";
    l.dialingAt = started;
    l.updated = started;
    return "accepted";
  });
  if (reservation.result !== "accepted")
    return fail(reservation.result || "Try again.", 409);
  const lead = reservation.rows.find((l) => l.id === body.id)!;

  let execution: string;
  try {
    const payload = await agentContext(req, lead);
    if (!payload) throw new BolnaError("Voice contact blocked.", 403);
    const result = await bolna(agent.key, "/call", {
      ...payload,
      agent_id: agent.agentId,
      from_phone_number: agent.from || undefined,
    });
    if (
      typeof result.execution_id !== "string" ||
      !/^[-\w]{1,150}$/.test(result.execution_id)
    )
      throw Error("Unconfirmed");
    execution = result.execution_id;
  } catch (e) {
    if (e instanceof BolnaError) {
      await store(req, (rows) => {
        const l = rows.find((l) => l.id === body.id);
        if (l?.dialingAt !== started) return "ignored";
        delete l.dialingAt;
        return "accepted";
      });
      throw e;
    }
    return fail(
      "Call status unknown. Check Bolna before trying again. No automatic retry.",
      502,
    );
  }
  try {
    await store(req, (rows) => {
      const l = rows.find((l) => l.id === lead.id);
      if (!l) return "ignored";
      if (l.dialingAt === started) delete l.dialingAt;
      l.dispatchAt = started;
      if (!l.calls.some((c) => c.id === execution))
        l.calls.unshift({
          id: execution,
          agent: agent.agentId,
          status: "queued",
          stages: ["queued"],
          at: started,
          summary: "",
          transcript: "",
          duration: 0,
        });
      return "accepted";
    });
  } catch {
    return fail(
      "Bolna accepted the call. Do not redial. Check execution " + execution,
      502,
    );
  }
  return reply({ execution });
}
async function route(req: NextRequest) {
  try {
    return await handle(req);
  } catch (e) {
    return e instanceof BolnaError
      ? fail(e.message, e.status)
      : fail("Connection unavailable. Check Bolna and private storage.", 502);
  }
}
export { route as GET, route as POST };
