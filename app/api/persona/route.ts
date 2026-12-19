import { agentContext } from "@/lib/knowledge";
import { authorized, store } from "@/lib/store";
import { callContext } from "@/lib/leads";
export async function POST(req: Request) {
  if (!authorized(req))
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  const phone = (await req.json().catch(() => null))?.recipient_phone_number;
  if (typeof phone !== "string" || !/^\+\d{8,15}$/.test(phone))
    return Response.json(
      { error: "Use a phone number with country code" },
      { status: 400 },
    );
  const { rows } = await store(req, (list) => {
    const match = list.find((l) => l.phone === phone);
    if (!match || !callContext(match)) return "blocked";
    match.lookupAt = new Date().toISOString();
    return "accepted";
  });
  const lead = rows.find((l) => l.phone === phone);
  if (!lead) return Response.json({ error: "Unknown buyer" }, { status: 404 });
  const context = await agentContext(req, lead);
  if (!context)
    return Response.json({ error: "Voice contact blocked" }, { status: 403 });
  return Response.json(context, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
