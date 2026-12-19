import {
  head,
  get,
  put,
  BlobNotFoundError,
  BlobPreconditionFailedError,
} from "@vercel/blob";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import type { Lead } from "./leads";
export function space(req: Request) {
  return new URL(req.url).searchParams.get("workspace") === "sandbox"
    ? "sandbox"
    : "master";
}
export async function store(req: Request, change?: (rows: Lead[]) => string) {
  return updateFile<Lead>(space(req) + ".json", change);
}
export async function updateFile<T>(
  path: string,
  change?: (rows: T[]) => string,
) {
  for (let n = 0; n < 5; n++) {
    let rows: T[] = [],
      etag = "";
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      // Use the storage ETag for writes. HTTP response ETags can differ after compression.
      if (change) {
        try {
          etag = (await head(path)).etag;
        } catch (err) {
          if (!(err instanceof BlobNotFoundError)) throw err;
        }
      }
      const file = await get(path, { access: "private", useCache: false });
      if (file?.statusCode === 200) {
        rows = await new Response(file.stream).json();
        if (change && !etag) continue;
      } else if (etag) continue;
    } else {
      if (process.env.VERCEL) throw Error("Private store required");
      mkdirSync(".data", { recursive: true });
      try {
        rows = JSON.parse(readFileSync(".data/" + path, "utf8"));
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
      }
    }
    const result = change?.(rows);
    if (result === "accepted" || result === "history") {
      if (!process.env.BLOB_READ_WRITE_TOKEN)
        writeFileSync(".data/" + path, JSON.stringify(rows), { mode: 0o600 });
      else
        try {
          await put(path, JSON.stringify(rows), {
            access: "private",
            addRandomSuffix: false,
            contentType: "application/json",
            allowOverwrite: !!etag,
            ifMatch: etag || undefined,
          });
        } catch (err) {
          if (err instanceof BlobPreconditionFailedError || (!etag && n < 2))
            continue;
          throw err;
        }
    }
    return { rows, result };
  }
  throw Error("Write conflict");
}

export function authorized(req: Request) {
  const secret =
    space(req) === "sandbox"
      ? process.env.SANDBOX_WEBHOOK_SECRET
      : process.env.WEBHOOK_SECRET;
  return !!secret && req.headers.get("x-webhook-secret") === secret;
}
