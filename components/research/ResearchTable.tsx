"use client";

import { useMemo, useState } from "react";
import { SetAnalysis } from "@/lib/research/types";
import { Trade } from "@/types/trade";
import { formatR } from "@/lib/calculations/trade";
import { cn } from "@/lib/utils";
import { SampleBadge } from "./SampleBadge";

export interface AnalysisRow {
  key: string;
  label: string;
  sub?: string;
  analysis: SetAnalysis;
  group?: string;
  trades?: Trade[];
}

type SortKey = "label" | "trades" | "winRate" | "avgR" | "netR" | "expectancy" | "profitFactor" | "maxDrawdownR" | "averageMaxRR" | "medianMaxRR";

const COLUMNS: { key: SortKey; label: string; align?: "right" }[] = [
  { key: "label", label: "Condition / Segment" },
  { key: "trades", label: "Trades", align: "right" },
  { key: "winRate", label: "Win Rate", align: "right" },
  { key: "avgR", label: "Avg R", align: "right" },
  { key: "netR", label: "Net R", align: "right" },
  { key: "expectancy", label: "Expectancy", align: "right" },
  { key: "profitFactor", label: "PF", align: "right" },
  { key: "maxDrawdownR", label: "Max DD", align: "right" },
  { key: "averageMaxRR", label: "Avg Max RR", align: "right" },
  { key: "medianMaxRR", label: "Median Max RR", align: "right" },
];

function cellValue(row: AnalysisRow, key: SortKey): string | number {
  switch (key) {
    case "label":
      return row.label.toLowerCase();
    case "trades":
      return row.analysis.trades;
    case "winRate":
      return row.analysis.winRate;
    case "avgR":
      return row.analysis.avgR;
    case "netR":
      return row.analysis.netR;
    case "expectancy":
      return row.analysis.expectancy;
    case "profitFactor":
      return row.analysis.profitFactor === Infinity ? Infinity : row.analysis.profitFactor;
    case "maxDrawdownR":
      return row.analysis.maxDrawdownR;
    case "averageMaxRR":
      return row.analysis.averageMaxRR ?? -Infinity;
    case "medianMaxRR":
      return row.analysis.medianMaxRR ?? -Infinity;
  }
}

export function ResearchTable({
  rows,
  onSelect,
  emptyText = "Not enough data yet.",
}: {
  rows: AnalysisRow[];
  onSelect?: (row: AnalysisRow) => void;
  emptyText?: string;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("netR");
  const [sortDir, setSortDir] = useState<1 | -1>(-1);

  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => {
      const va = cellValue(a, sortKey);
      const vb = cellValue(b, sortKey);
      if (va === vb) return 0;
      const cmp = va > vb ? 1 : -1;
      return cmp * sortDir;
    });
  }, [rows, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) setSortDir((d) => (d === 1 ? -1 : 1));
    else {
      setSortKey(key);
      setSortDir(key === "label" ? 1 : -1);
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-border text-muted">
            {COLUMNS.map((c) => (
              <th
                key={c.key}
                onClick={() => toggleSort(c.key)}
                className={cn(
                  "px-3 py-2 font-medium whitespace-nowrap select-none cursor-pointer hover:text-foreground",
                  c.align === "right" && "text-right",
                  sortKey === c.key && "text-foreground"
                )}
              >
                {c.label}
                {sortKey === c.key && <span className="ml-0.5">{sortDir === -1 ? "↓" : "↑"}</span>}
              </th>
            ))}
            <th className="px-3 py-2 text-right font-medium whitespace-nowrap">Sample</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => {
            const a = row.analysis;
            return (
              <tr
                key={row.key}
                onClick={() => onSelect?.(row)}
                className={cn(
                  "border-b border-border/60 hover:bg-surface-2 transition-colors",
                  onSelect && "cursor-pointer"
                )}
              >
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{row.label}</span>
                    {row.sub && <span className="text-muted text-[10px]">{row.sub}</span>}
                  </div>
                </td>
                <td className="px-3 py-2 text-right font-mono-num">{a.trades}</td>
                <td className="px-3 py-2 text-right font-mono-num">
                  {a.winRate.toFixed(0)}%
                </td>
                <td className={cn("px-3 py-2 text-right font-mono-num", a.avgR >= 0 ? "text-green" : "text-red")}>
                  {formatR(a.avgR)}
                </td>
                <td className={cn("px-3 py-2 text-right font-mono-num font-semibold", a.netR >= 0 ? "text-green" : "text-red")}>
                  {formatR(a.netR)}
                </td>
                <td className={cn("px-3 py-2 text-right font-mono-num", a.expectancy >= 0 ? "text-green" : "text-red")}>
                  {formatR(a.expectancy)}
                </td>
                <td className="px-3 py-2 text-right font-mono-num">
                  {a.profitFactor === Infinity ? "∞" : a.profitFactor.toFixed(2)}
                </td>
                <td className="px-3 py-2 text-right font-mono-num text-red">-{a.maxDrawdownR.toFixed(1)}</td>
                <td className="px-3 py-2 text-right font-mono-num">
                  {a.averageMaxRR == null ? "—" : `${a.averageMaxRR.toFixed(2)}R`}
                </td>
                <td className="px-3 py-2 text-right font-mono-num">
                  {a.medianMaxRR == null ? "—" : `${a.medianMaxRR.toFixed(2)}R`}
                </td>
                <td className="px-3 py-2 flex justify-end">
                  <div className="flex flex-col items-end gap-0.5">
                    <SampleBadge sample={a.sample} />
                    <span className="text-[10px] text-muted">
                      Max RR {a.maxRRRecorded}/{a.trades}
                    </span>
                  </div>
                </td>
              </tr>
            );
          })}
          {sorted.length === 0 && (
            <tr>
              <td colSpan={COLUMNS.length + 1} className="text-center text-muted py-8">
                {emptyText}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}