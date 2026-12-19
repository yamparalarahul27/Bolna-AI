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

export function support(
  req: NextRequest,
  code: unknown = req.cookies.get("crm")?.value,
) {
  const secret =
    space(req) === "sandbox"
      ? process.env.SANDBOX_BOLNA_SUPPORT_SECRET
      : process.env.BOLNA_SUPPORT_SECRET;
  return !!secret && code === secret;
}
