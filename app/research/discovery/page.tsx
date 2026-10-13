"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { ResearchFilters } from "@/components/research/Filters";
import { ResearchTable, AnalysisRow } from "@/components/research/ResearchTable";
import { StrategyMatrix } from "@/components/research/StrategyMatrix";
import { ResearchDrilldown, Drilldown } from "@/components/research/ResearchDrilldown";
import { ConditionEffects } from "@/components/research/ConditionEffects";
import { Trade } from "@/types/trade";
import { useJournalStore } from "@/lib/store";
import { emptyFilter, filterTrades, availableTimeframes, describeFilter } from "@/lib/research/filters";
import { analyzeCombinations, analyzeSet } from "@/lib/research/engine";
import { CONDITION_SPECS, evaluateConditions } from "@/lib/research/conditions";
import { ResearchFilter, ConditionRow } from "@/lib/research/types";
import { formatR } from "@/lib/calculations/trade";

function toRows(rows: ConditionRow[], pred: (c: ConditionRow) => boolean, minTrades: number): AnalysisRow[] {
  return rows
    .filter((c) => c.presentAnalysis.trades >= minTrades)
    .filter(pred)
    .map((c) => ({
      key: c.id,
      label: c.presentLabel,
      sub: `${c.absentLabel}: ${formatR(c.absentAnalysis.avgR)}`,
      analysis: c.presentAnalysis,
      trades: c.present,
    }));
}

export default function EdgeDiscoveryPage() {
  const trades = useJournalStore((s) => s.trades);
  const strategies = useJournalStore((s) => s.strategies);
  const instruments = useJournalStore((s) => s.instruments);

  const [filter, setFilter] = useState<ResearchFilter>(emptyFilter);
  const [drilldown, setDrilldown] = useState<Drilldown | null>(null);
  const [viewAll, setViewAll] = useState(false);

  const strategiesList = useMemo(() => strategies.map((s) => ({ id: s.id, name: s.name })), [strategies]);
  const allSymbols = useMemo(() => {
    return [...new Set([
      ...instruments.filter((i) => i.active).map((i) => i.symbol),
      ...trades.map((t) => t.symbol),
    ])].sort();
  }, [instruments, trades]);
  const allTimeframes = useMemo(() => availableTimeframes(trades), [trades]);

  const filtered = useMemo(() => filterTrades(trades, filter), [trades, filter]);
  const stats = useMemo(() => analyzeSet(filtered), [filtered]);
  const conditions = useMemo(() => evaluateConditions(filtered, 2), [filtered]);
  const minEdge = Math.max(2, Math.min(5, Math.round(filtered.length / 4)));

  const positive = useMemo(
    () => toRows(conditions, (c) => c.presentAnalysis.netR > 0 && c.presentAnalysis.avgR > 0.05, minEdge),
    [conditions, minEdge]
  );
  const negative = useMemo(
    () => toRows(conditions, (c) => c.presentAnalysis.avgR < -0.05, minEdge),
    [conditions, minEdge]
  );
  const combos = useMemo(
    () => analyzeCombinations(filtered, CONDITION_SPECS, 5).slice(0, 12),
    [filtered]
  );
  const comboRows = useMemo<AnalysisRow[]>(
    () =>
      combos.map((c) => ({
        key: c.key,
        label: c.label,
        analysis: c.analysis,
        trades: c.trades,
      })),
    [combos]
  );

  const openDrill = (title: string, list: Trade[]) => {
    if (list.length === 0) return;
    setDrilldown({ title, trades: list });
  };

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Edge Discovery"
        subtitle="Conditions where your journal shows a measurable edge — and the ones to stay away from"
      />

      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
        <Card>
          <CardHeader>
            <CardTitle>Scope</CardTitle>
          </CardHeader>
          <CardContent>
            <ResearchFilters
              filter={filter}
              onChange={setFilter}
              allSymbols={allSymbols}
              allTimeframes={allTimeframes}
              strategies={strategiesList}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Overview</CardTitle>
            <div className="ml-auto text-[11px] text-muted">{describeFilter(filter)}</div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatCard label="Trades" value={String(stats.trades)} sub={stats.sample.label} />
              <StatCard label="Win Rate" value={`${stats.winRate.toFixed(1)}%`} />
              <StatCard label="Avg R" value={formatR(stats.avgR)} tone={stats.avgR >= 0 ? "positive" : "negative"} />
              <StatCard label="Net R" value={formatR(stats.netR)} tone={stats.netR >= 0 ? "positive" : "negative"} />
            </div>
            {stats.sample.tone !== "good" && (
              <div className="mt-3 text-[11px] text-amber leading-relaxed">
                ⚠ {stats.sample.note} Treat every edge below as a hypothesis, not a green light.
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Positive Edges</CardTitle>
              <span className="ml-auto text-[11px] text-muted">Present vs absent · ≥ {minEdge} trades</span>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[420px] overflow-y-auto">
                <ResearchTable
                  rows={positive}
                  onSelect={(r) => openDrill(r.label, r.trades ?? [])}
                  emptyText="No positive edges in this scope yet."
                />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Negative Edges — Conditions to Avoid</CardTitle>
              <span className="ml-auto text-[11px] text-muted">≥ {minEdge} trades</span>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[420px] overflow-y-auto">
                <ResearchTable
                  rows={negative}
                  onSelect={(r) => openDrill(r.label, r.trades ?? [])}
                  emptyText="Nothing consistently negative in this scope."
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle>Condition Breakdown</CardTitle>
            <button
              onClick={() => setViewAll((v) => !v)}
              className="text-[11px] text-accent hover:underline"
            >
              {viewAll ? "Show impactful only" : "Show all conditions"}
            </button>
          </CardHeader>
          <CardContent className="p-0">
            <ConditionEffects
              rows={viewAll ? conditions : conditions.filter((c) => c.impact.usable)}
              onDrill={openDrill}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Co-Occurring Combinations</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="max-h-[340px] overflow-y-auto">
              <ResearchTable
                rows={comboRows}
                onSelect={(r) => openDrill(r.label, r.trades ?? [])}
                emptyText="No combos with ≥ 5 trades yet."
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Strategy × Instrument Edge Map</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <StrategyMatrix
              trades={filtered}
              strategies={strategiesList}
              minTrades={Math.max(1, Math.min(5, Math.floor(filtered.length / 6)))}
              onDrill={openDrill}
            />
          </CardContent>
        </Card>

        <div className="bg-surface-2 border border-border rounded-md px-4 py-3 text-[11px] text-muted leading-relaxed">
          Observed performance shows <b>association, not causation</b>. These edges describe what has happened in your journal; there is no guarantee they continue. Validate a candidate edge forward before trusting it.
        </div>
      </div>

      <ResearchDrilldown drilldown={drilldown} onClose={() => setDrilldown(null)} />
    </div>
  );
}