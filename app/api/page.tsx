import Link from "next/link";
import { Brand } from "@/components/brand";
import { ApiGuide } from "@/components/api-guide";

export const metadata = { title: "Agent API | Bolna CRM" };
export default async function ApiPage({
  searchParams,
}: {
  searchParams: Promise<{ workspace?: string }>;
}) {
  const sandbox = (await searchParams).workspace === "sandbox";
  return (
    <>
      <header>
        <div className="shell bar">
          <Link href="/" className="brand" aria-label="Bolna CRM overview">
            <Brand />
          </Link>
          <Link href="/" className="text-sm font-medium text-[#0065df]">
            Back to CRM
          </Link>
        </div>
      </header>
      <ApiGuide key={String(sandbox)} sandbox={sandbox} />
    </>
  );
}
