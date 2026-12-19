import { type NextRequest } from "next/server";
import { z } from "zod";
import { allowed } from "@/lib/access";
import { knowledge } from "@/lib/knowledge";
import { questionKey } from "@/lib/leads";
function reply(body: object, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function GET(req: NextRequest) {
  if (!allowed(req))
    return reply({ error: "Sign in as Property Developer." }, 401);
  return reply((await knowledge(req)).rows);
}
const input = z.object({
  question: z.string().trim().min(3).max(300),
  answer: z.string().trim().max(800),
  updated: z.string().optional(),
});
export async function POST(req: NextRequest) {
  if (!allowed(req))
    return reply({ error: "Sign in as Property Developer." }, 401);
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return reply({ error: "JSON required." }, 403);
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return reply({ error: "Check the question and answer." }, 400);
  const { question, answer, updated } = parsed.data;
  const { rows, result } = await knowledge(req, (list) => {
    const index = list.findIndex(
      (item) => questionKey(item.question) === questionKey(question),
    );
    if (list[index]?.updated !== updated)
      return "Answer changed. Reload before editing.";
    if (!answer && index < 0) return "Enter an answer.";
    if (index >= 0) list.splice(index, 1);
    if (answer)
      list.unshift({ question, answer, updated: new Date().toISOString() });
    if (JSON.stringify(list).length > 12000)
      return "Project answers are full. Shorten or remove an answer.";
    return "accepted";
  });
  return result === "accepted" ? reply(rows) : reply({ error: result }, 409);
}
