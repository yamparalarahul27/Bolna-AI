import { store, authorized } from "@/lib/store";
import { ingest } from "@/lib/leads";
export function GET() {
  return Response.json({ service: "Bolna CRM", method: "POST" });
}
export async function POST(req: Request) {
  if (!authorized(req))
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const { result } = await store(req, (rows) => ingest(rows, body));
  return Response.json(
    { result },
    { status: result === "invalid" ? 400 : 200 },
  );
}
