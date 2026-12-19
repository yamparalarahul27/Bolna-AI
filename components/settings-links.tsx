import Link from "next/link";
import { PlugsConnectedIcon } from "@phosphor-icons/react/PlugsConnected";
import { CodeIcon } from "@phosphor-icons/react/Code";
export function SettingsLinks({ mode }: { mode: string }) {
  return (
    <>
      <Link
        href={
          "/integrations?workspace=" +
          (mode === "Sandbox" ? "sandbox" : "master")
        }
        className="flex items-center gap-1 text-sm font-medium text-[#545e6d] hover:text-primary"
        aria-label="Integrations"
        title="Integrations"
      >
        <PlugsConnectedIcon size={19} />
        <span className="hidden xl:inline">Integrations</span>
      </Link>
      <Link
        className="flex gap-1 items-center text-sm text-[#545e6d] hover:text-primary font-medium"
        href={mode === "Sandbox" ? "/api?workspace=sandbox" : "/api"}
      >
        <CodeIcon size={18} weight="bold" />
        API
      </Link>
    </>
  );
}
