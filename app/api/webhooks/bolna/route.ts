import { store, space } from "@/lib/store";
import { ingest } from "@/lib/leads";
export function GET() {
  return Response.json({ service: "Bolna CRM", method: "POST" });
}
export async function POST(req: Request) {
  const secret =
    space(req) === "sandbox"
      ? process.env.SANDBOX_WEBHOOK_SECRET
      : process.env.WEBHOOK_SECRET;
  if (!secret || req.headers.get("x-webhook-secret") !== secret)
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const { result } = await store(req, (rows) => ingest(rows, body));
  return Response.json(
    { result },
    { status: result === "invalid" ? 400 : 200 },
  );
}
