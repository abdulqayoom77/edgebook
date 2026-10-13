"use client";

import { rDistribution } from "@/lib/research/engine";
import { Trade } from "@/types/trade";
import { cn } from "@/lib/utils";

export function RDistribution({ trades }: { trades: Trade[] }) {
  const rows = rDistribution(trades);
  const max = Math.max(1, ...rows.map((r) => r.count));

  return (
    <div className="flex items-end gap-3 h-28 px-1">
      {rows.map((r) => (
        <div key={r.label} className="flex-1 flex flex-col items-center justify-end gap-1 h-full min-w-0">
          <span
            className={cn("font-mono-num text-[11px] font-semibold", r.count > 0 ? "text-foreground" : "text-muted/50")}
          >
            {r.count}
          </span>
          <div
            className={cn(
              "w-full rounded-t transition-all",
              r.count === 0
                ? "bg-border/40"
                : r.from >= 1
                  ? "bg-green"
                  : r.to <= 0
                    ? "bg-red"
                    : "bg-border"
            )}
            style={{ height: `${Math.max(4, (r.count / max) * 72)}px` }}
          />
          <span className="text-[9px] text-muted whitespace-nowrap overflow-hidden max-w-full">{r.label}</span>
        </div>
      ))}
    </div>
  );
}