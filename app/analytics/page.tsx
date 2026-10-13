"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { TradeTable } from "@/components/trades/TradeTable";
import { TradeDetail } from "@/components/trades/TradeDetail";
import { TradeFilterBar } from "@/components/filters/TradeFilterBar";
import { useJournalStore } from "@/lib/store";
import { useUIStore } from "@/lib/store/ui";
import {
  computeStats,
  computeSetupPerformance,
  computeFailureReasons,
  computeConditional,
  computeQualityMatrix,
} from "@/lib/calculations/stats";
import { filterTrades, describeTradeScope } from "@/lib/tradeFilters";
import { formatCurrency, formatR } from "@/lib/calculations/trade";
import { Trade } from "@/types/trade";
import { cn } from "@/lib/utils";

export default function AnalyticsPage() {
  const trades = useJournalStore((s) => s.trades);
  const backtests = useJournalStore((s) => s.backtests);
  const settings = useJournalStore((s) => s.settings);
  const tradeFilters = useUIStore((s) => s.tradeFilters);
  const [selected, setSelected] = useState<Trade | null>(null);
  const [failureFilter, setFailureFilter] = useState<string | null>(null);

  const activeBacktest = backtests.find((b) => b.id === settings.activeBacktestId) ?? backtests[0];
  const filteredTrades = useMemo(
    () => filterTrades(trades, tradeFilters, activeBacktest?.id ?? null),
    [trades, tradeFilters, activeBacktest]
  );

  const stats = useMemo(() => computeStats(filteredTrades), [filteredTrades]);
  const setupRows = useMemo(() => computeSetupPerformance(filteredTrades), [filteredTrades]);
  const failureRows = useMemo(() => computeFailureReasons(filteredTrades), [filteredTrades]);
  const quality = useMemo(() => computeQualityMatrix(filteredTrades), [filteredTrades]);

  const conditionals = useMemo(() => {
    return [
      computeConditional(filteredTrades, (t) => t.liquidityEvents.includes("Inducement") || t.inducement === "Present", "Inducement Present"),
      computeConditional(filteredTrades, (t) => !t.liquidityEvents.includes("Inducement") && t.inducement !== "Present", "Inducement Absent"),
      computeConditional(filteredTrades, (t) => t.htfAlignment === "Aligned", "HTF Aligned"),
      computeConditional(filteredTrades, (t) => t.htfAlignment === "Counter-trend", "HTF Counter-trend"),
      computeConditional(filteredTrades, (t) => t.session === "London", "London Session"),
      computeConditional(filteredTrades, (t) => t.session === "New York", "New York Session"),
      computeConditional(filteredTrades, (t) => t.session === "London/NY Overlap", "London/NY Overlap"),
    ].filter((r) => r.trades > 0);
  }, [filteredTrades]);

  const filteredForFailure = failureFilter
    ? filteredTrades.filter((t) => t.failureReasons.includes(failureFilter as never))
    : [];

  const maxFailureCount = Math.max(1, ...failureRows.map((r) => r.count));
  const maxQualityCount = Math.max(1, ...quality.map((q) => q.count));

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Analytics" subtitle={describeTradeScope(tradeFilters, backtests, activeBacktest)} />
      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
        <TradeFilterBar />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="Total Trades" value={String(stats.totalTrades)} />
          <StatCard label="Wins / Losses / BE" value={`${stats.wins} / ${stats.losses} / ${stats.breakevens}`} />
          <StatCard label="Win Rate" value={`${stats.winRate.toFixed(1)}%`} />
          <StatCard label="Loss Rate" value={`${stats.lossRate.toFixed(1)}%`} />
          <StatCard label="Net P&L" value={formatCurrency(stats.netPnl)} tone={stats.netPnl >= 0 ? "positive" : "negative"} />
          <StatCard label="Net R" value={formatR(stats.netR)} tone={stats.netR >= 0 ? "positive" : "negative"} />
          <StatCard label="Average Win" value={formatCurrency(stats.avgWin)} tone="positive" />
          <StatCard label="Average Loss" value={formatCurrency(-stats.avgLoss)} tone="negative" />
          <StatCard label="Average R" value={formatR(stats.avgR)} />
          <StatCard label="Largest Win" value={formatCurrency(stats.bestTrade)} tone={stats.bestTrade >= 0 ? "positive" : "negative"} />
          <StatCard label="Largest Loss" value={formatCurrency(stats.worstTrade)} tone={stats.worstTrade < 0 ? "negative" : "positive"} />
          <StatCard label="Profit Factor" value={stats.profitFactor === Infinity ? "∞" : stats.profitFactor.toFixed(2)} />
          <StatCard label="Expectancy" value={formatCurrency(stats.expectancy)} tone={stats.expectancy >= 0 ? "positive" : "negative"} />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Setup Performance</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted">
                  <th className="text-left font-medium px-4 py-2">Setup</th>
                  <th className="text-right font-medium px-4 py-2">Trades</th>
                  <th className="text-right font-medium px-4 py-2">Win Rate</th>
                  <th className="text-right font-medium px-4 py-2">Avg R</th>
                  <th className="text-right font-medium px-4 py-2">Net R</th>
                </tr>
              </thead>
              <tbody>
                {setupRows.map((r) => (
                  <tr key={r.setup} className="border-b border-border/60">
                    <td className="px-4 py-2">{r.setup}</td>
                    <td className="px-4 py-2 text-right font-mono-num">{r.trades}</td>
                    <td className="px-4 py-2 text-right font-mono-num">{r.winRate.toFixed(0)}%</td>
                    <td className={cn("px-4 py-2 text-right font-mono-num", r.avgR >= 0 ? "text-green" : "text-red")}>{formatR(r.avgR)}</td>
                    <td className={cn("px-4 py-2 text-right font-mono-num font-semibold", r.netR >= 0 ? "text-green" : "text-red")}>{formatR(r.netR)}</td>
                  </tr>
                ))}
                {setupRows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center text-muted py-6">Not enough data yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Why Am I Losing?</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {failureRows.length === 0 && <div className="text-muted text-sm py-4 text-center">No losses recorded yet.</div>}
            {failureRows.map((r) => (
              <button
                key={r.reason}
                onClick={() => setFailureFilter(failureFilter === r.reason ? null : r.reason)}
                className={cn(
                  "flex items-center gap-3 text-left group",
                  failureFilter === r.reason && "opacity-100"
                )}
              >
                <span className="w-40 shrink-0 text-xs text-muted group-hover:text-foreground truncate">{r.reason}</span>
                <div className="flex-1 h-5 bg-surface-2 rounded overflow-hidden">
                  <div
                    className={cn("h-full bg-red/70 rounded", failureFilter === r.reason && "bg-red")}
                    style={{ width: `${(r.count / maxFailureCount) * 100}%` }}
                  />
                </div>
                <span className="w-6 text-right text-xs font-mono-num text-muted">{r.count}</span>
              </button>
            ))}
            {failureFilter && (
              <div className="mt-4 border-t border-border pt-4">
                <div className="text-xs text-muted mb-2">Trades with &quot;{failureFilter}&quot;</div>
                <TradeTable trades={filteredForFailure} onSelect={setSelected} compact />
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Conditional Performance</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {conditionals.length === 0 && <div className="text-muted text-sm py-2">Not enough data yet.</div>}
              {conditionals.map((c) => (
                <div key={c.label} className="flex items-center justify-between text-xs">
                  <span>{c.label}</span>
                  <span className="font-mono-num text-muted">
                    {c.trades} trades · {c.winRate.toFixed(0)}% WR ·{" "}
                    <span className={c.avgR >= 0 ? "text-green" : "text-red"}>{formatR(c.avgR)} avg</span>
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Trade Quality vs Result</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                {quality.map((q) => (
                  <div key={q.label} className="bg-surface-2 border border-border rounded-md p-3 flex flex-col gap-1">
                    <span className="text-[11px] text-muted uppercase tracking-wide">{q.label}</span>
                    <span className="text-xl font-semibold font-mono-num">{q.count}</span>
                    <div className="h-1.5 bg-border rounded overflow-hidden">
                      <div
                        className={cn(
                          "h-full",
                          q.label.startsWith("Good") ? "bg-green" : "bg-red"
                        )}
                        style={{ width: `${(q.count / maxQualityCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-muted mt-3 leading-relaxed">
                A winning trade can still be bad execution. A losing trade can still be good execution.
                Watch <b>Bad Wins</b> and <b>Good Losses</b> closely — they reveal whether outcome is masking process.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
      <TradeDetail trade={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
