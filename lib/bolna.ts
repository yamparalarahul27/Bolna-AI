import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
} from "node:crypto";
import { space, updateFile } from "./store";
import { z } from "zod";

export const credentials = z.object({
  agentId: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i)
    .transform((v) => v.toLowerCase()),
  key: z
    .string()
    .trim()
    .transform((v) => v.replace(/^Bearer\s+/i, ""))
    .pipe(z.string().regex(/^[!-~]{8,1024}$/)),
  from: z
    .string()
    .trim()
    .regex(/^(?:\+[1-9]\d{7,14})?$/)
    .default(""),
});
type Connection = z.infer<typeof credentials> & {
  name: string;
  verified: string;
  revision: string;
};
type Sealed = { iv: string; tag: string; body: string };
export class BolnaError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
export const publicInfo = (c: Connection | null) =>
  c
    ? {
        agentId: c.agentId,
        name: c.name,
        verified: c.verified,
        from: c.from,
        revision: c.revision,
      }
    : null;
function localKey() {
  const path = ".data/.connection-key";
  mkdirSync(".data", { recursive: true });
  if (!existsSync(path)) {
    try {
      writeFileSync(path, randomBytes(32), { mode: 0o600, flag: "wx" });
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
    }
  }
  const key = readFileSync(path);
  if (key.length !== 32)
    throw new BolnaError("Local storage key unavailable.", 503);
  return key;
}
function vault(req: Request) {
  const workspace = space(req);
  // Derive a workspace-specific encryption key from the existing server-side store credential.
  const root =
    process.env.BLOB_READ_WRITE_TOKEN || (!process.env.VERCEL && localKey());
  if (!root) throw new BolnaError("Private storage is unavailable.", 503);
  const key = Buffer.from(
    hkdfSync("sha256", root, "bolna-crm-v1", workspace, 32),
  );
  return { key, path: workspace + "-bolna.json" };
}
export async function connection(req: Request): Promise<Connection | null> {
  const { key, path } = vault(req);
  const item = (await updateFile<Sealed>(path)).rows[0];
  if (!item) return null;
  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(item.iv, "base64"),
    );
    decipher.setAuthTag(Buffer.from(item.tag, "base64"));
    return JSON.parse(
      Buffer.concat([
        decipher.update(Buffer.from(item.body, "base64")),
        decipher.final(),
      ]).toString("utf8"),
    );
  } catch {
    throw new BolnaError("Storage key changed. Reconnect the agent.", 409);
  }
}
export async function saveConnection(req: Request, value: Connection | null) {
  const { key, path } = vault(req);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([
    cipher.update(JSON.stringify(value)),
    cipher.final(),
  ]).toString("base64");
  const item = {
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    body,
  };
  await updateFile<Sealed>(path, (rows) => {
    rows.length = 0;
    if (value) rows.push(item);
    return "accepted";
  });
}
export async function bolna(key: string, path: string, payload?: object) {
  const response = await fetch("https://api.bolna.ai" + path, {
    method: payload ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: payload ? JSON.stringify(payload) : undefined,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) {
    if (response.status === 401 || response.status === 403)
      throw new BolnaError("Check the API key and access to this agent.", 403);
    if (response.status === 404)
      throw new BolnaError("Bolna could not find this agent or call.", 404);
    if (response.status === 429)
      throw new BolnaError(
        "Bolna is rate limiting requests. Try again later.",
        429,
      );
    if (response.status === 400 && path === "/call") {
      const detail = await response.json().catch(() => null);
      if (
        String(detail?.message || detail?.detail || "").includes(
          "Trial accounts can only make calls to verified phone numbers",
        )
      )
        throw new BolnaError(
          "Verify this number in Bolna first. Trial accounts require SMS verification. Verify and call starts a real call.",
          422,
        );
    }
    if (response.status >= 500) throw Error("Provider unavailable");
    throw new BolnaError(
      "Bolna rejected the request. Check the agent, phone numbers and account balance.",
      422,
    );
  }
  return response.json();
}
export async function verify(
  input: z.infer<typeof credentials>,
): Promise<Connection> {
  const data = await bolna(input.key, "/v2/agent/" + input.agentId);
  if (data?.id?.toLowerCase() !== input.agentId)
    throw new BolnaError("Agent ID could not be verified.", 422);
  return {
    ...input,
    name:
      typeof data.agent_name === "string"
        ? data.agent_name.slice(0, 120)
        : "Bolna agent",
    verified: new Date().toISOString(),
    revision: crypto.randomUUID(),
  };
}
