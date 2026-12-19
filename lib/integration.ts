export type ConnectedAgent = {
  agentId: string;
  from: string;
  name: string;
  verified: string;
  revision: string;
};
export class IntegrationError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
export async function requestIntegration(
  workspace: string,
  body?: object,
  activity = false,
) {
  const r = await fetch(
    "/api/bolna?workspace=" +
      workspace.toLowerCase() +
      (activity ? "&activity=1" : ""),
    {
      cache: "no-store",
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  const data = await r.json();
  if (!r.ok)
    throw new IntegrationError(data.error || "Connection failed", r.status);
  return data as {
    connection: ConnectedAgent | null;
    lastWebhook?: string;
    secret?: string;
    execution?: string;
    result?: string;
  };
}
