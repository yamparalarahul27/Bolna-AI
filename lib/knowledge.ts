import { space, updateFile } from "./store";
import type { Lead } from "./leads";
import { callContext } from "./leads";
export type Answer = { question: string; answer: string; updated: string };
export const knowledge = (req: Request, change?: (rows: Answer[]) => string) =>
  updateFile<Answer>(space(req) + "-energia-answers.json", change);
export async function agentContext(req: Request, l: Lead) {
  const payload = callContext(l);
  if (!payload) return null;
  const { rows } = await knowledge(req);
  return {
    ...payload,
    user_data: {
      ...payload.user_data,
      project_faq: JSON.stringify(
        rows.map(({ question, answer }) => ({ question, answer })),
      ),
    },
  };
}
