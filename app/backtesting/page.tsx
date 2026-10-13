"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { StatCard } from "@/components/ui/StatCard";
import { TradeTable } from "@/components/trades/TradeTable";
import { TradeDetail } from "@/components/trades/TradeDetail";
import { useJournalStore } from "@/lib/store";
import { useUIStore } from "@/lib/store/ui";
import { computeStats } from "@/lib/calculations/stats";
import { formatCurrency } from "@/lib/calculations/trade";
import { defaultInstrumentForSymbol } from "@/lib/catalog/instruments";
import { InstrumentSelect } from "@/components/ui/InstrumentSelect";
import { Trade } from "@/types/trade";
import { cn } from "@/lib/utils";

export default function BacktestingPage() {
  const backtests = useJournalStore((s) => s.backtests);
  const trades = useJournalStore((s) => s.trades);
  const settings = useJournalStore((s) => s.settings);
  const strategies = useJournalStore((s) => s.strategies);
  const instruments = useJournalStore((s) => s.instruments);
  const accounts = useJournalStore((s) => s.accounts);
  const addBacktest = useJournalStore((s) => s.addBacktest);
  const setActiveBacktest = useJournalStore((s) => s.setActiveBacktest);
  const openAddTrade = useUIStore((s) => s.openAddTrade);

  const [selected, setSelected] = useState<Trade | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    symbol: "XAUUSD",
    month: "",
    startingBalance: "10000",
    riskPerTrade: "25",
    accountId: "",
  });

  const activeId = settings.activeBacktestId ?? backtests[0]?.id;
  const active = backtests.find((b) => b.id === activeId) ?? backtests[0];

  const activeTrades = useMemo(
    () => trades.filter((t) => t.backtestId === active?.id && t.category !== "CHART_MARKUP"),
    [trades, active]
  );
  const analysisTrades = useMemo(
    () => trades.filter((t) => t.backtestId === active?.id && t.category === "CHART_MARKUP"),
    [trades, active]
  );
  const stats = useMemo(() => computeStats(activeTrades), [activeTrades]);

  function handleCreate() {
    if (!form.month.trim()) return;
    const instrument =
      instruments.find((i) => i.symbol === form.symbol) ??
      defaultInstrumentForSymbol(form.symbol);
    const account = accounts.find((a) => a.id === form.accountId) ?? null;
    const name = `${form.symbol} — ${form.month}`;
    const newSession = addBacktest({
      name,
      symbol: instrument.symbol,
      instrumentId: instrument.id,
      assetClass: instrument.assetClass,
      instrument: instrument.symbol,
      month: form.month,
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date().toISOString().slice(0, 10),
      startingBalance: parseFloat(form.startingBalance) || account?.startingBalance || 10000,
      riskModel: account?.riskModel ?? settings.riskModel,
      riskPerTrade: parseFloat(form.riskPerTrade) || account?.riskPerTrade || settings.riskPerTrade,
      riskPercent: account?.riskPercent ?? settings.riskPercent,
      strategyId: strategies[0]?.id ?? null,
      timezone: account?.timezone ?? "UTC",
      accountId: account?.id ?? null,
      pipSize: instrument.pipSize ?? settings.pipSize,
      pointSize: instrument.pointSize ?? settings.pointSize,
    });
    setActiveBacktest(newSession.id);
    setCreating(false);
    setForm({ symbol: "XAUUSD", month: "", startingBalance: "10000", riskPerTrade: "25", accountId: "" });
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Backtesting"
        subtitle="Create sessions and log trades against a defined starting balance and risk"
        actions={
          <>
            <Button variant="outline" onClick={() => setCreating((c) => !c)}>
              + New Session
            </Button>
            <Button variant="primary" onClick={openAddTrade} disabled={!active}>
              + Add Trade
            </Button>
          </>
        }
      />
      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
        <div className="flex gap-2 flex-wrap">
          {backtests.map((b) => (
            <button
              key={b.id}
              onClick={() => setActiveBacktest(b.id)}
              className={cn(
                "px-3 py-2 rounded-md border text-xs font-medium text-left min-w-[160px]",
                b.id === active?.id ? "bg-accent/15 border-accent text-accent" : "bg-surface border-border text-muted hover:text-foreground"
              )}
            >
              <div className="font-semibold">{b.symbol}</div>
              <div>{b.month}</div>
            </button>
          ))}
        </div>

        {creating && (
          <Card>
            <CardHeader>
              <CardTitle>New Backtest Session</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-3 items-end">
              <div className="flex flex-col gap-1.5 md:col-span-2">
                <Label>Instrument</Label>
                <InstrumentSelect value={form.symbol} onChange={(_i, symbol) => setForm({ ...form, symbol })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Month</Label>
                <Input placeholder="October 2025" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Starting Balance</Label>
                <Input value={form.startingBalance} onChange={(e) => setForm({ ...form, startingBalance: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Risk Per Trade</Label>
                <Input value={form.riskPerTrade} onChange={(e) => setForm({ ...form, riskPerTrade: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Account</Label>
                <select
                  value={form.accountId}
                  onChange={(e) => setForm({ ...form, accountId: e.target.value })}
                  className="h-8 px-2 rounded-md bg-surface-2 border border-border text-sm text-foreground font-mono-num focus:outline-none focus:ring-1 focus:ring-accent"
                >
                  <option value="">Default settings</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
              <div className="col-span-2 md:col-span-4 flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setCreating(false)}>Cancel</Button>
                <Button variant="primary" onClick={handleCreate}>Create Session</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {active && (
          <>
            <Card>
              <CardHeader>
                <CardTitle>{active.name}</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatCard label="Starting Balance" value={formatCurrency(active.startingBalance)} />
                <StatCard label="Risk Per Trade" value={formatCurrency(active.riskPerTrade)} />
                <StatCard label="Net P&L" value={formatCurrency(stats.netPnl)} tone={stats.netPnl >= 0 ? "positive" : "negative"} />
                <StatCard label="Win Rate" value={`${stats.winRate.toFixed(1)}%`} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Trades ({activeTrades.length})</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <TradeTable trades={activeTrades} onSelect={setSelected} />
              </CardContent>
            </Card>

            {analysisTrades.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Missed / Analysis Trades ({analysisTrades.length})</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <TradeTable trades={analysisTrades} onSelect={setSelected} />
                </CardContent>
              </Card>
            )}
          </>
        )}

        {!active && (
          <div className="text-center text-muted py-16 text-sm">
            No backtest sessions yet. Create one to get started.
          </div>
        )}
      </div>
      <TradeDetail trade={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
