import Link from "next/link";
import { Brand } from "@/components/brand";
import { Integration } from "@/components/integration";

export const metadata = { title: "Integrations | Bolna CRM" };
export default async function Integrations({
  searchParams,
}: {
  searchParams: Promise<{ workspace?: string }>;
}) {
  const workspace =
    (await searchParams).workspace === "sandbox" ? "Sandbox" : "Master";
  return (
    <>
      <header>
        <div className="shell bar">
          <Link href="/" className="brand">
            <Brand />
          </Link>
          <Link href="/" className="font-medium text-[#0065df]">
            Back to CRM
          </Link>
        </div>
      </header>
      <main className="shell crm-page">
        <div className="title">
          <h1>Integrations</h1>
          <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
            {["Master", "Sandbox"].map((w) => (
              <Link
                key={w}
                href={"/integrations?workspace=" + w.toLowerCase()}
                aria-current={w === workspace ? "page" : undefined}
                className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 aria-[current=page]:bg-white aria-[current=page]:text-blue-700 aria-[current=page]:shadow-sm"
              >
                {w}
              </Link>
            ))}
          </div>
        </div>
        <Integration workspace={workspace} key={workspace} />
      </main>
    </>
  );
}
