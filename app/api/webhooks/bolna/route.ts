import { store, authorized } from "@/lib/store";
import { ingest } from "@/lib/leads";
export function GET() {
  return Response.json({ service: "Bolna CRM", method: "POST" });
}
export async function POST(req: Request) {
  if (!authorized(req))
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const { result } = await store(req, (rows) => {
    const state = ingest(rows, body);
    if (state === "accepted" || state === "history") {
      const call = rows
        .find((l) => l.calls.some((c) => c.id === body.id.trim()))
        ?.calls.find((c) => c.id === body.id.trim());
      if (call) call.webhookAt = new Date().toISOString();
    }
    return state;
  });
  return Response.json(
    { result },
    { status: result === "invalid" ? 400 : 200 },
  );
}
