"use client";

import { Trade } from "@/types/trade";
import { formatCurrency, formatR } from "@/lib/calculations/trade";
import { cn } from "@/lib/utils";

const resultTone: Record<string, string> = {
  TP: "text-green",
  SL: "text-red",
  BE: "text-muted",
  Manual: "",
};

export function TradeTable({
  trades,
  onSelect,
  compact = false,
  columns,
}: {
  trades: Trade[];
  onSelect: (trade: Trade) => void;
  compact?: boolean;
  columns?: string[];
}) {
  const allColumns = [
    "date",
    "tradeNumber",
    "instrument",
    "direction",
    "session",
    "entry",
    "stopLoss",
    "takeProfit",
    "rr",
    "result",
    "pnl",
    "r",
    "setup",
    "quality",
  ];
  const cols = columns ?? (compact ? ["tradeNumber", "date", "direction", "entry", "stopLoss", "takeProfit", "result", "pnl", "r"] : allColumns);

  const headerLabels: Record<string, string> = {
    date: "Date",
    tradeNumber: "#",
    instrument: "Instrument",
    direction: "Dir",
    session: "Session",
    entry: "Entry",
    stopLoss: "SL",
    takeProfit: "TP",
    rr: "RR",
    result: "Result",
    pnl: "P&L",
    r: "R",
    setup: "Setup",
    quality: "Quality",
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-border text-muted">
            {cols.map((c) => (
              <th key={c} className={cn("text-left font-medium px-3 py-2 whitespace-nowrap", (c === "pnl" || c === "r" || c === "entry" || c === "stopLoss" || c === "takeProfit" || c === "rr") && "text-right")}>
                {headerLabels[c]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {trades.length === 0 && (
            <tr>
              <td colSpan={cols.length} className="text-center text-muted py-8">
                No trades yet. Press <kbd className="px-1 py-0.5 bg-surface-2 rounded border border-border">N</kbd> to add one.
              </td>
            </tr>
          )}
          {trades.map((t) => {
            const rr = Math.abs(t.takeProfit - t.entry) / (Math.abs(t.entry - t.stopLoss) || 1);
            return (
              <tr
                key={t.id}
                onClick={() => onSelect(t)}
                className="border-b border-border/60 hover:bg-surface-2 cursor-pointer transition-colors"
              >
                {cols.map((c) => {
                  switch (c) {
                    case "date":
                      return <td key={c} className="px-3 py-2 whitespace-nowrap">{t.date}</td>;
                    case "tradeNumber":
                      return <td key={c} className="px-3 py-2 font-mono-num text-muted">{t.tradeNumber}</td>;
                    case "instrument":
                      return <td key={c} className="px-3 py-2">{t.symbol}</td>;
                    case "direction":
                      return (
                        <td key={c} className={cn("px-3 py-2 font-semibold", t.direction === "BUY" ? "text-green" : "text-red")}>
                          {t.direction}
                        </td>
                      );
                    case "session":
                      return <td key={c} className="px-3 py-2 whitespace-nowrap">{t.session}</td>;
                    case "entry":
                      return <td key={c} className="px-3 py-2 text-right font-mono-num">{t.entry}</td>;
                    case "stopLoss":
                      return <td key={c} className="px-3 py-2 text-right font-mono-num">{t.stopLoss}</td>;
                    case "takeProfit":
                      return <td key={c} className="px-3 py-2 text-right font-mono-num">{t.takeProfit}</td>;
                    case "rr":
                      return <td key={c} className="px-3 py-2 text-right font-mono-num">1:{rr.toFixed(1)}</td>;
                    case "result":
                      return (
                        <td key={c} className={cn("px-3 py-2 font-semibold", resultTone[t.result])}>
                          {t.result}
                        </td>
                      );
                    case "pnl":
                      return (
                        <td key={c} className={cn("px-3 py-2 text-right font-mono-num font-medium", t.pnl >= 0 ? "text-green" : "text-red")}>
                          {formatCurrency(t.pnl)}
                        </td>
                      );
                    case "r":
                      return (
                        <td key={c} className={cn("px-3 py-2 text-right font-mono-num font-medium", t.rMultiple >= 0 ? "text-green" : "text-red")}>
                          {formatR(t.rMultiple)}
                        </td>
                      );
                    case "setup":
                      return (
                        <td key={c} className="px-3 py-2 max-w-[220px] truncate text-muted">
                          {[...t.orderBlocks, ...t.confirmations].slice(0, 3).join(", ")}
                        </td>
                      );
                    case "quality":
                      return <td key={c} className="px-3 py-2">{t.entryQuality}</td>;
                    default:
                      return <td key={c} className="px-3 py-2" />;
                  }
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
