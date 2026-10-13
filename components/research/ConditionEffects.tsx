"use client";

import { useState } from "react";
import { ConditionRow } from "@/lib/research/types";
import { formatR } from "@/lib/calculations/trade";
import { cn } from "@/lib/utils";
import { SampleBadge } from "./SampleBadge";

function verdictClasses(tone: ConditionRow["impact"]["tone"]): string {
  switch (tone) {
    case "positive":
      return "bg-green-soft text-green border-green";
    case "negative":
      return "bg-red-soft text-red border-red";
    case "neutral":
      return "bg-surface-2 text-muted border-border";
    case "muted":
      return "bg-surface-2 text-muted border-border";
  }
}

/** Visual present vs absent comparison for every researched condition. */
export function ConditionEffects({
  rows,
  onDrill,
}: {
  rows: ConditionRow[];
  onDrill: (label: string, trades: import("@/types/trade").Trade[]) => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div className="flex flex-col">
      {rows.length === 0 && <div className="text-muted text-sm py-6 text-center">No conditions to analyze yet.</div>}
      {rows.map((row) => {
        const p = row.presentAnalysis;
        const a = row.absentAnalysis;
        const maxBar = Math.max(2, Math.abs(p.avgR), Math.abs(a.avgR));
        const isOpen = expanded === row.id;
        return (
          <div key={row.id} className="border-b border-border/60 last:border-0">
            <button
              onClick={() => {
                setExpanded(isOpen ? null : row.id);
                if (!isOpen) onDrill(row.presentLabel, row.present);
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-2 transition-colors group"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium truncate group-hover:text-foreground">{row.label}</span>
                  <span
                    className={cn(
                      "shrink-0 px-2 py-0.5 rounded border text-[10px] font-medium",
                      verdictClasses(row.impact.tone)
                    )}
                  >
                    {row.impact.verdict}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="w-[92px] shrink-0 text-right text-[10px] text-muted">{row.presentLabel}</span>
                  <div className="flex-1 h-3 bg-surface-2 rounded overflow-hidden relative">
                    <div className="absolute left-1/2 top-0 bottom-0 w-px bg-border" />
                    <div
                      className={cn(
                        "absolute top-0 bottom-0",
                        p.avgR >= 0 ? "bg-green" : "bg-red",
                        isOpen && p.avgR >= 0 && "bg-green/70",
                        isOpen && p.avgR < 0 && "bg-red/70"
                      )}
                      style={{
                        left: "50%",
                        width: `${Math.min(100, (Math.abs(p.avgR) / maxBar) * 50)}%`,
                        transform: p.avgR >= 0 ? "translateX(0)" : "translateX(-100%)",
                      }}
                    />
                  </div>
                  <span className={cn("w-12 shrink-0 text-right font-mono-num text-[11px]", p.avgR >= 0 ? "text-green" : "text-red")}>
                    {formatR(p.avgR)}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="w-[92px] shrink-0 text-right text-[10px] text-muted">{row.absentLabel}</span>
                  <div className="flex-1 h-3 bg-surface-2 rounded overflow-hidden relative">
                    <div className="absolute left-1/2 top-0 bottom-0 w-px bg-border" />
                    <div
                      className={cn("absolute top-0 bottom-0", a.avgR >= 0 ? "bg-accent/70" : "bg-border")}
                      style={{
                        left: "50%",
                        width: `${Math.min(100, (Math.abs(a.avgR) / maxBar) * 50)}%`,
                        transform: a.avgR >= 0 ? "translateX(0)" : "translateX(-100%)",
                      }}
                    />
                  </div>
                  <span className={cn("w-12 shrink-0 text-right font-mono-num text-[11px]", a.avgR >= 0 ? "text-accent" : "text-muted")}>
                    {formatR(a.avgR)}
                  </span>
                </div>
              </div>
              <SampleBadge sample={p.sample} />
              <span className="text-muted text-[10px] shrink-0">{isOpen ? "−" : "+"}</span>
            </button>

            {isOpen && (
              <div className="px-4 pb-3 pt-0.5 grid grid-cols-2 md:grid-cols-4 gap-2">
                {[
                  { label: "With condition", value: `${p.trades} trades · ${p.winRate.toFixed(0)}% WR · ${formatR(p.netR)} net` },
                  { label: "Without condition", value: `${a.trades} trades · ${a.winRate.toFixed(0)}% WR · ${formatR(a.netR)} net` },
                  { label: "Impact (with − without)", value: `${row.impact.avgRDelta >= 0 ? "+" : ""}${row.impact.avgRDelta.toFixed(2)}R avg` },
                  { label: "Sample", value: row.impact.usable ? "Comparable sides" : "One side too small to compare" },
                ].map((item) => (
                  <div key={item.label} className="bg-surface-2 border border-border rounded-md px-3 py-2">
                    <div className="text-[10px] uppercase tracking-wide text-muted">{item.label}</div>
                    <div className="text-xs font-mono-num mt-0.5">{item.value}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}