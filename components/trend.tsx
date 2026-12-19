import type { Lead } from "@/lib/leads";
import { ist } from "@/lib/demo";
export function Trend({ data, color }: { data: Lead[]; color: string }) {
  const counts = Array.from(
    { length: 7 },
    (_, i) =>
      data.filter((l) =>
        ist(Date.parse(l.updated)).startsWith(
          ist(Date.now() - (6 - i) * 86400000).slice(0, 10),
        ),
      ).length,
  );
  return (
    <svg
      className="trend"
      viewBox="0 0 80 32"
      role="img"
      aria-label={"Leads last updated each day this week " + counts.join(", ")}
    >
      {counts.map((v, i) => {
        const y = 29 - (26 * v) / Math.max(1, ...counts);
        return (
          <rect
            key={i}
            x={i * 11}
            y={y}
            height={32 - y}
            width={7}
            rx={2}
            fill={color}
            opacity={i === 6 ? 1 : 0.26 + i * 0.06}
          >
            <title>{v} updated</title>
          </rect>
        );
      })}
    </svg>
  );
}
