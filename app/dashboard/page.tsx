"use client";

import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { EquityCurve } from "@/components/charts/EquityCurve";
import { InsightsCard } from "@/components/dashboard/InsightsCard";
import { computeInsights } from "@/lib/calculations/insights";
import { DrawdownChart } from "@/components/charts/DrawdownChart";
import { RDistribution } from "@/components/charts/RDistribution";
import { PnlCalendar } from "@/components/charts/PnlCalendar";
import {
  computeDailyPnl,
  computeDrawdownSeries,
  computeMonthlyPnl,
  computeRDistribution,
} from "@/lib/calculations/showcase";
import { TradeTable } from "@/components/trades/TradeTable";
import { TradeDetail } from "@/components/trades/TradeDetail";
import { TradeFilterBar } from "@/components/filters/TradeFilterBar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { useJournalStore } from "@/lib/store";
import { useUIStore } from "@/lib/store/ui";
import { computeStats, computeEquityCurve } from "@/lib/calculations/stats";
import { filterTrades, describeTradeScope } from "@/lib/tradeFilters";
import { formatCurrency, formatR } from "@/lib/calculations/trade";
import { Trade } from "@/types/trade";

export default function DashboardPage() {
  const trades = useJournalStore((s) => s.trades);
  const backtests = useJournalStore((s) => s.backtests);
  const settings = useJournalStore((s) => s.settings);
  const tradeFilters = useUIStore((s) => s.tradeFilters);
  const openAddTrade = useUIStore((s) => s.openAddTrade);
  const [selected, setSelected] = useState<Trade | null>(null);
  const [replay, setReplay] = useState<number | null>(null);

  const activeBacktest = backtests.find((b) => b.id === settings.activeBacktestId) ?? backtests[0];
  const filteredTrades = useMemo(
    () => filterTrades(trades, tradeFilters, activeBacktest?.id ?? null),
    [trades, tradeFilters, activeBacktest]
  );

  const scopeBacktest =
    tradeFilters.session === "CURRENT"
      ? activeBacktest
      : tradeFilters.session !== "ALL"
      ? backtests.find((b) => b.id === tradeFilters.session)
      : null;

  const stats = useMemo(() => computeStats(filteredTrades), [filteredTrades]);
  const equity = useMemo(
    () => computeEquityCurve(filteredTrades, activeBacktest?.startingBalance ?? 10000),
    [filteredTrades, activeBacktest]
  );

  const startBalance = activeBacktest?.startingBalance ?? 10000;
  const drawdown = useMemo(() => computeDrawdownSeries(filteredTrades, startBalance), [filteredTrades, startBalance]);
  const maxDrawdown = Math.min(0, ...drawdown.map((d) => d.drawdown));
  const rDist = useMemo(() => computeRDistribution(filteredTrades), [filteredTrades]);
  const daily = useMemo(() => computeDailyPnl(filteredTrades), [filteredTrades]);
  const monthly = useMemo(() => computeMonthlyPnl(filteredTrades), [filteredTrades]);
  const balanceSpark = useMemo(() => equity.map((p) => p.balance), [equity]);
  const rSpark = useMemo(() => equity.map((p) => p.r ?? 0), [equity]);

  const insights = useMemo(() => computeInsights(filteredTrades), [filteredTrades]);

  // Equity replay: reveal the curve trade by trade.
  const replaying = replay !== null && replay < equity.length - 1;
  useEffect(() => {
    if (replay === null) return;
    if (replay >= equity.length - 1) return;
    const step = Math.max(1, Math.ceil(equity.length / 120));
    const id = setTimeout(() => setReplay((r) => (r === null ? r : Math.min(r + step, equity.length - 1))), 35);
    return () => clearTimeout(id);
  }, [replay, equity.length]);
  const shownEquity = replay === null ? equity : equity.slice(0, replay + 1);
  const replayPoint = replay === null ? null : equity[Math.min(replay, equity.length - 1)];

  const totalPips = useMemo(() => {
    const pipSize = activeBacktest?.pipSize ?? settings.pipSize ?? 0.1;
    return filteredTrades.reduce((sum, t) => {
      const slDistance = Math.abs(t.entry - t.stopLoss);
      // R multiple already encodes win/loss magnitude relative to risk (1R = SL distance).
      const realizedDist = t.rMultiple * slDistance;
      return sum + realizedDist / pipSize;
    }, 0);
  }, [filteredTrades, activeBacktest, settings.pipSize]);

  const recent = [...filteredTrades]
    .sort((a, b) => new Date(b.date + "T" + b.time).getTime() - new Date(a.date + "T" + a.time).getTime())
    .slice(0, 8);

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Dashboard"
        subtitle={describeTradeScope(tradeFilters, backtests, activeBacktest)}
        actions={
          <Button variant="primary" onClick={openAddTrade}>
            + Add Trade
          </Button>
        }
      />
      <div className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col gap-6">
        <TradeFilterBar />

        {scopeBacktest && (
          <Card>
            <CardHeader>
              <CardTitle>{scopeBacktest.name}</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-2 text-sm font-mono-num">
              <InfoRow label="Instrument" value={scopeBacktest.instrument} />
              <InfoRow label="Period" value={scopeBacktest.month} />
              <InfoRow label="Trades" value={String(stats.totalTrades)} />
              <InfoRow label="Wins" value={String(stats.wins)} />
              <InfoRow label="Losses" value={String(stats.losses)} />
              <InfoRow label="Win Rate" value={`${stats.winRate.toFixed(1)}%`} />
              <InfoRow label="Net P&L" value={formatCurrency(stats.netPnl)} />
              <InfoRow label="Net R" value={formatR(stats.netR)} />
              <InfoRow label="Current Pips" value={`${totalPips >= 0 ? "+" : ""}${totalPips.toFixed(0)}`} />
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard index={0} label="Net P&L" value={formatCurrency(stats.netPnl)} tone={stats.netPnl >= 0 ? "positive" : "negative"} spark={balanceSpark} />
          <StatCard index={1} label="Total R" value={formatR(stats.netR)} tone={stats.netR >= 0 ? "positive" : "negative"} spark={rSpark} />
          <StatCard index={2} label="Win Rate" value={`${stats.winRate.toFixed(1)}%`} tone={stats.winRate >= 50 ? "positive" : "neutral"} sub={`${stats.wins}W · ${stats.losses}L`} />
          <StatCard index={3} label="Profit Factor" value={stats.profitFactor === Infinity ? "∞" : stats.profitFactor.toFixed(2)} tone={stats.profitFactor >= 1 ? "positive" : "negative"} />
          <StatCard index={4} label="Total Trades" value={String(stats.totalTrades)} />
          <StatCard index={5} label="Average R" value={formatR(stats.avgR)} tone={stats.avgR >= 0 ? "positive" : "negative"} />
          <StatCard index={6} label="Max Drawdown" value={`${maxDrawdown.toFixed(1)}%`} tone={maxDrawdown < -10 ? "negative" : "neutral"} />
          <StatCard index={7} label="Best Trade" value={formatCurrency(stats.bestTrade)} tone="positive" sub={`Worst ${formatCurrency(stats.worstTrade)}`} />
        </div>

        <Card>
          <CardHeader className="flex items-center">
            <CardTitle>Equity Curve</CardTitle>
            <div className="ml-auto flex items-center gap-3">
              {replayPoint && (
                <span className="font-mono-num text-[11px] text-muted">
                  Trade {replayPoint.index} · {replayPoint.date} ·{" "}
                  <span className={replayPoint.balance >= startBalance ? "text-green" : "text-red"}>
                    {formatCurrency(replayPoint.balance - startBalance)}
                  </span>
                </span>
              )}
              <Button size="sm" variant="outline" disabled={replaying || equity.length < 3} onClick={() => setReplay(0)}>
                {replaying ? "Replaying…" : replay === null ? "▶ Replay" : "↻ Replay again"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <EquityCurve points={shownEquity} fullPoints={equity} animate={replay === null} />
          </CardContent>
        </Card>

        <InsightsCard insights={insights} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Drawdown</CardTitle>
            </CardHeader>
            <CardContent>
              <DrawdownChart data={drawdown} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>R-Multiple Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <RDistribution data={rDist} />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>P&amp;L Calendar</CardTitle>
          </CardHeader>
          <CardContent>
            <PnlCalendar days={daily} months={monthly} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Trades</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <TradeTable trades={recent} onSelect={setSelected} compact />
          </CardContent>
        </Card>
      </div>
      <TradeDetail trade={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between md:block">
      <span className="text-muted text-xs block">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
