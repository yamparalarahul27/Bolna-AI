import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GET, POST } from "../app/api/bolna/route";
import { POST as publish, GET as answers } from "../app/api/knowledge/route";
import { agentContext } from "../lib/knowledge";
import { store } from "../lib/store";
import { ingest } from "../lib/leads";

test("workspace credential vault, verification, call reservation, refresh and disconnect", async () => {
  const cwd = process.cwd(),
    root = mkdtempSync(join(tmpdir(), "crm-connection-"));
  const original = globalThis.fetch;
  process.chdir(root);
  delete process.env.BLOB_READ_WRITE_TOKEN;
  delete process.env.VERCEL;
  process.env.CRM_SECRET = "test-master";
  process.env.SANDBOX_BOLNA_SUPPORT_SECRET = "test-support";
  process.env.SANDBOX_CRM_SECRET = "test-qa";
  const agentId = "12fcbe15-810c-4832-acc9-1e1380628b5d",
    key = "test-api-key-unique";
  const url = "http://localhost/api/bolna?workspace=sandbox";
  const phone = "+12025550157";
  let calls = 0;
  globalThis.fetch = async (input, options) => {
    const u = String(input);
    if (new Headers(options?.headers).get("Authorization") !== "Bearer " + key)
      return Response.json({}, { status: 401 });
    if (u === "https://api.bolna.ai/v2/agent/" + agentId)
      return Response.json({ id: agentId, agent_name: "QA Agent" });
    if (u === "https://api.bolna.ai/call") {
      const payload = JSON.parse(String(options?.body));
      assert.equal(payload.user_data.brochure_interest, "Mantri Energia");
      assert.ok(payload.user_data.lead_name);
      assert.deepEqual(JSON.parse(payload.user_data.project_faq), [
        { question: "Is there a gym?", answer: "Yes, there is a gym." },
      ]);
      assert.equal(payload.user_data.project_name, "Mantri Energia");
      assert.equal(payload.recipient_phone_number, phone);
      assert.equal(payload.agent_id, agentId);
      assert.equal(payload.from_phone_number, undefined);
      calls++;
      return Response.json({ execution_id: "mock-call", status: "queued" });
    }
    if (u === "https://api.bolna.ai/executions/mock-call")
      return Response.json({
        id: "mock-call",
        agent_id: agentId,
        user_number: phone,
        status: "completed",
        transcript: "Example transcript",
        extracted_data: { Call_Outcome: "Site_Visit_Booked" },
      });
    throw Error("No external requests allowed");
  };
  const send = async (
    body?: object,
    workspace = "sandbox",
    code = ["connect", "test", "disconnect"].includes((body as any)?.action)
      ? "test-support"
      : "test-qa",
  ) => {
    const req = new NextRequest(url.replace("sandbox", workspace), {
      method: body ? "POST" : "GET",
      headers: { cookie: "crm=" + code, "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const res = await (body ? POST : GET)(req);
    const json = await res.json();
    assert.ok(!JSON.stringify(json).includes(key));
    return { status: res.status, ...json };
  };
  try {
    assert.equal((await send(undefined, "master")).status, 401);
    assert.equal((await send(undefined, "sandbox", "wrong")).status, 401);
    for (const action of ["connect", "header", "disconnect", "test"])
      assert.equal((await send({ action }, "sandbox", "test-qa")).status, 403);
    assert.equal(
      (await send({ action: "call" }, "sandbox", "test-support")).status,
      403,
    );
    const result = await send({ action: "connect", agentId, key });
    assert.equal(result.status, 200);
    assert.ok(!readFileSync(".data/sandbox-bolna.json", "utf8").includes(key));
    assert.equal(
      (await send({ action: "connect", agentId, key: "rejected-key" })).status,
      403,
    );
    assert.equal((await send({ action: "test" })).connection.name, "QA Agent");
    assert.equal(
      (await send(undefined, "master", "test-master")).connection,
      null,
    );
    const req = new Request(url);
    const { rows } = await store(req, (list) =>
      ingest(list, { id: "seed", user_number: phone, status: "busy" }),
    );
    const faq = (code: string, body?: object, workspace = "sandbox") =>
      new NextRequest("http://localhost/api/knowledge?workspace=" + workspace, {
        method: body ? "POST" : "GET",
        headers: { cookie: "crm=" + code, "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
    const value = {
      question: "Is there a gym?",
      answer: "Yes, there is a gym.",
    };
    assert.equal((await publish(faq("test-support", value))).status, 401);
    const published = await (await publish(faq("test-qa", value))).json();
    assert.equal(published[0].answer, value.answer);
    assert.equal((await publish(faq("test-qa", value))).status, 409);
    assert.deepEqual(
      await (await answers(faq("test-master", undefined, "master"))).json(),
      [],
    );
    const other = await agentContext(req, {
      ...rows[0],
      phone: "+12025550159",
      name: "Another buyer",
    });
    assert.deepEqual(JSON.parse(other!.user_data.project_faq), [value]);
    const args = {
      action: "call",
      id: phone,
      revision: result.connection.revision,
      updated: rows[0].updated,
      confirmed: true,
    };
    assert.equal((await send({ ...args, confirmed: false })).status, 400);
    assert.equal((await send({ ...args, revision: "stale" })).status, 409);
    const responses = await Promise.all([send(args), send(args)]);
    assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
    assert.equal(calls, 1);
    const queued = (await store(req)).rows[0];
    assert.equal(queued.calls[0].status, "queued");
    assert.equal(
      (await send({ ...args, updated: queued.updated })).status,
      409,
    );
    assert.equal(
      (await send({ action: "refresh", id: phone, execution: "mock-call" }))
        .status,
      200,
    );
    const finished = (await store(req)).rows[0];
    assert.equal(finished.calls.length, 2);
    assert.equal(
      finished.calls.find((c) => c.id === "mock-call")?.outcome,
      "Visit booked",
    );
    const stop = await store(req, (list) =>
      ingest(list, {
        id: "stop",
        status: "completed",
        user_number: phone,
        extracted_data: { Call_Outcome: "DND_Opt_Out" },
      }),
    );
    assert.equal(
      (await send({ ...args, updated: stop.rows[0].updated })).status,
      409,
    );
    assert.equal(calls, 1);
    assert.equal(
      (await publish(faq("test-qa", { ...published[0], answer: "" }))).status,
      200,
    );
    assert.deepEqual(await (await answers(faq("test-qa"))).json(), []);
    await send({ action: "disconnect" });
    assert.equal((await send()).connection, null);
  } finally {
    globalThis.fetch = original;
    process.chdir(cwd);
    rmSync(root, { recursive: true, force: true });
  }
});
