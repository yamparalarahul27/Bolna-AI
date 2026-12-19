import type { NextRequest } from "next/server";
import { space } from "./store";
export function valid(req: NextRequest, code: unknown) {
  return (
    (!!process.env.CRM_SECRET && code === process.env.CRM_SECRET) ||
    (space(req) === "sandbox" &&
      !!process.env.SANDBOX_CRM_SECRET &&
      code === process.env.SANDBOX_CRM_SECRET)
  );
}
export const allowed = (req: NextRequest) =>
  valid(req, req.cookies.get("crm")?.value);
