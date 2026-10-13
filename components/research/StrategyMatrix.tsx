"use client";

import { strategyInstrumentMatrix } from "@/lib/research/engine";
import { Trade } from "@/types/trade";
import { formatR } from "@/lib/calculations/trade";
import { cn } from "@/lib/utils";

export function StrategyMatrix({
  trades,
  strategies,
  minTrades,
  onDrill,
}: {
  trades: Trade[];
  strategies: { id: string; name: string }[];
  minTrades: number;
  onDrill: (label: string, trades: Trade[]) => void;
}) {
  const matrix = strategyInstrumentMatrix(trades, strategies, minTrades);
  const staticRows = [...strategies, { id: "none", name: "No strategy" }];

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-border text-muted">
            <th className="text-left font-medium px-3 py-2">Strategy</th>
            {matrix.symbols.map((s) => (
              <th key={s} className="text-right font-medium px-3 py-2 whitespace-nowrap">{s}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {staticRows.map((strategy) => (
            <tr key={strategy.id} className="border-b border-border/60">
              <td className="px-3 py-2 font-medium whitespace-nowrap">{strategy.name}</td>
              {matrix.symbols.map((sym) => {
                const cell = matrix.cells[strategy.id]?.[sym];
                if (!cell) {
                  return <td key={sym} className="px-3 py-2 text-right text-muted/40">·</td>;
                }
                return (
                  <td key={sym} className="px-2 py-1">
                    <button
                      onClick={() => onDrill(`${strategy.name} · ${sym}`, trades.filter((t) => (t.strategyId ?? "none") === strategy.id && t.symbol === sym))}
                      className={cn(
                        "w-full rounded-md px-2 py-1 text-right border transition-colors",
                        cell.netR > 0
                          ? "bg-green-soft border-green/30 hover:border-green"
                          : cell.netR < 0
                            ? "bg-red-soft border-red/30 hover:border-red"
                            : "bg-surface-2 border-border hover:border-foreground/30"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted font-mono-num">{cell.trades}</span>
                        <span className={cn("font-mono-num font-semibold", cell.netR > 0 ? "text-green" : cell.netR < 0 ? "text-red" : "text-muted")}>
                          {formatR(cell.avgR)}
                        </span>
                      </div>
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
          {matrix.symbols.length === 0 && (
            <tr>
              <td colSpan={staticRows.length + 1} className="text-center text-muted py-8">
                No instrument data for this scope yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}