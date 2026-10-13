"use client";

import { useMemo, useState } from "react";
import { nanoid } from "nanoid";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { Trade } from "@/types/trade";
import { ResearchFilters } from "@/components/research/Filters";
import {
  ResearchTable,
  AnalysisRow,
} from "@/components/research/ResearchTable";
import { ConditionEffects } from "@/components/research/ConditionEffects";
import { EdgeScoreCard } from "@/components/research/EdgeScore";
import { RDistribution } from "@/components/research/RDistribution";
import { StrategyMatrix } from "@/components/research/StrategyMatrix";
import {
  CumulativeRChart,
  RollingChart,
} from "@/components/research/PerformanceOverTime";
import {
  ResearchDrilldown,
  Drilldown,
} from "@/components/research/ResearchDrilldown";
import { ResearchLibrary } from "@/components/research/ResearchLibrary";
import { useJournalStore } from "@/lib/store";
import { useResearchStore } from "@/lib/store/research";
import {
  emptyFilter,
  filterTrades,
  availableTimeframes,
  describeFilter,
} from "@/lib/research/filters";
import {
  analyzeAssetClass,
  analyzeCombinations,
  analyzeDirection,
  analyzeExecutionQuality,
  analyzeFailureReasons,
  analyzeHtfBias,
  analyzeInstrument,
  analyzePlannedRR,
  analyzeRealizedRR,
  analyzeSession,
  analyzeSetupQuality,
  analyzeStrategy,
  analyzeTimeframe,
  analyzeSet,
  analyzeMaxRR,
  qualityQuadrants,
  splitStability,
} from "@/lib/research/engine";
import { CONDITION_SPECS, evaluateConditions } from "@/lib/research/conditions";
import {
  buildFilteredCsv,
  buildSnapshotSummary,
  buildSummaryText,
} from "@/lib/research/summary";
import { buildInsights } from "@/lib/research/insights";
import { ResearchFilter, SegmentRow } from "@/lib/research/types";
import { downloadCsv, downloadJson } from "@/lib/storage/local";
import { formatCurrency, formatR } from "@/lib/calculations/trade";
import { cn } from "@/lib/utils";

const PLANNED_RR_BUCKETS = [
  { label: "≤ 1:1", test: (r: number) => r <= 1 },
  { label: "1:1–2:1", test: (r: number) => r > 1 && r <= 2 },
  { label: "2:1–3:1", test: (r: number) => r > 2 && r <= 3 },
  { label: "3:1–5:1", test: (r: number) => r > 3 && r <= 5 },
  { label: "> 5:1", test: (r: number) => r > 5 },
];

const COMBO_MIN_OPTIONS = ["5", "10", "20", "30", "50", "100"] as const;

function toRows(rows: SegmentRow[]): AnalysisRow[] {
  return rows.map((r) => ({
    key: r.key,
    label: r.label,
    analysis: r.analysis,
    trades: r.trades,
  }));
}

export default function ResearchPage() {
  const trades = useJournalStore((s) => s.trades);
  const strategies = useJournalStore((s) => s.strategies);
  const instruments = useJournalStore((s) => s.instruments);

  const savedFilters = useResearchStore((s) => s.savedFilters);
  const snapshots = useResearchStore((s) => s.snapshots);
  const saveFilter = useResearchStore((s) => s.saveFilter);
  const deleteFilter = useResearchStore((s) => s.deleteFilter);
  const addSnapshot = useResearchStore((s) => s.addSnapshot);
  const deleteSnapshot = useResearchStore((s) => s.deleteSnapshot);

  const [filter, setFilter] = useState<ResearchFilter>(emptyFilter);
  const [comboMin, setComboMin] = useState<
    "5" | "10" | "20" | "30" | "50" | "100"
  >("5");
  const [drilldown, setDrilldown] = useState<Drilldown | null>(null);
  const [copied, setCopied] = useState(false);

  const strategiesList = useMemo(
    () => strategies.map((s) => ({ id: s.id, name: s.name })),
    [strategies],
  );
  const allSymbols = useMemo(() => {
    return [
      ...new Set([
        ...instruments.filter((i) => i.active).map((i) => i.symbol),
        ...trades.map((t) => t.symbol),
      ]),
    ].sort();
  }, [instruments, trades]);
  const allTimeframes = useMemo(() => availableTimeframes(trades), [trades]);

  const filtered = useMemo(
    () => filterTrades(trades, filter),
    [trades, filter],
  );
  const stats = useMemo(() => analyzeSet(filtered), [filtered]);
  const maxRRStats = useMemo(() => analyzeMaxRR(filtered), [filtered]);
  const conditions = useMemo(() => evaluateConditions(filtered, 3), [filtered]);
  const combos = useMemo(
    () => analyzeCombinations(filtered, CONDITION_SPECS, Number(comboMin)),
    [filtered, comboMin],
  );
  const insights = useMemo(
    () =>
      buildInsights(filtered, conditions, combos, filtered.length < 30 ? 2 : 5),
    [filtered, conditions, combos],
  );

  const segments: Record<string, AnalysisRow[]> = useMemo(() => {
    return {
      strategies: toRows(analyzeStrategy(filtered, strategiesList)),
      instruments: toRows(analyzeInstrument(filtered)),
      assets: toRows(analyzeAssetClass(filtered)),
      sessions: toRows(analyzeSession(filtered)),
      directions: toRows(analyzeDirection(filtered)),
      timeframes: toRows(analyzeTimeframe(filtered)),
      setupQuality: toRows(analyzeSetupQuality(filtered)),
      executionQuality: toRows(analyzeExecutionQuality(filtered)),
      htfBias: toRows(analyzeHtfBias(filtered)),
      plannedRR: toRows(analyzePlannedRR(filtered, PLANNED_RR_BUCKETS)),
      realizedRR: toRows(analyzeRealizedRR(filtered)),
    };
  }, [filtered, strategiesList]);

  const failures = useMemo(() => analyzeFailureReasons(filtered), [filtered]);
  const quadrants = useMemo(() => qualityQuadrants(filtered), [filtered]);
  const stability = useMemo(() => splitStability(filtered), [filtered]);
  const rollingWindow = useMemo(
    () => Math.max(5, Math.min(20, Math.round(filtered.length / 3) * 2)),
    [filtered.length],
  );

  const conditionRows = useMemo<AnalysisRow[]>(
    () =>
      conditions.map((c) => ({
        key: c.id,
        label: c.presentLabel,
        sub: c.impact.verdict,
        analysis: c.presentAnalysis,
        trades: c.present,
      })),
    [conditions],
  );

  const comboRows = useMemo<AnalysisRow[]>(
    () =>
      combos.map((c) => ({
        key: c.key,
        label: c.label,
        analysis: c.analysis,
        trades: c.trades,
      })),
    [combos],
  );

  const openDrill = (title: string, list: Trade[]) => {
    if (list.length === 0) return;
    setDrilldown({ title, trades: list });
  };

  const handleExportCsv = () => {
    downloadCsv("research-trades.csv", buildFilteredCsv(filtered));
  };
  const handleExportJson = () => {
    downloadJson("research-summary.json", {
      generatedAt: new Date().toISOString(),
      scope: describeFilter(filter),
      summary: buildSnapshotSummary(filtered),
      trades: buildFilteredCsv(filtered),
    });
  };
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        buildSummaryText(filtered, filter, describeFilter(filter)),
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard unavailable
    }
  };
  const handleTakeSnapshot = () => {
    addSnapshot({
      id: nanoid(),
      name: `Snapshot ${new Date().toLocaleDateString()} · ${snapshots.length + 1}`,
      createdAt: new Date().toISOString(),
      filter,
      summary: buildSnapshotSummary(filtered),
    });
  };

  const maxFailure = Math.max(1, ...failures.map((f) => f.trades.length));

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Research"
        subtitle="Evidence from your own journal — every number is computed from your trades"
        actions={
          <>
            <Button size="sm" onClick={handleExportCsv}>
              Export CSV
            </Button>
            <Button size="sm" onClick={handleExportJson}>
              Export JSON
            </Button>
            <Button size="sm" onClick={handleCopy}>
              {copied ? "Copied ✓" : "Copy summary"}
            </Button>
          </>
        }
      />

      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
        {/* Scope & library */}
        <Card>
          <CardHeader>
            <CardTitle>Research Scope</CardTitle>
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
            <CardTitle>Strategy Potential</CardTitle>
            <span className="ml-auto text-[11px] text-muted">
              Maximum favorable movement, separate from realized R
            </span>
          </CardHeader>
          <CardContent>
            {maxRRStats.recordedTrades === 0 ? (
              <div className="text-sm text-muted py-3">
                No Maximum RR has been recorded in this scope.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <StatCard
                    label="Average Maximum RR"
                    value={`${maxRRStats.average.toFixed(2)}R`}
                  />
                  <StatCard
                    label="Median Maximum RR"
                    value={`${maxRRStats.median.toFixed(2)}R`}
                  />
                  <StatCard
                    label="Recorded Sample"
                    value={`${maxRRStats.recordedTrades} / ${maxRRStats.totalTrades}`}
                    sub="trades with Maximum RR"
                  />
                  <StatCard
                    label="Potential Quality"
                    value={
                      maxRRStats.recordedTrades < 10
                        ? "Small sample"
                        : "Usable sample"
                    }
                    tone={
                      maxRRStats.recordedTrades < 10 ? "negative" : "positive"
                    }
                  />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-4">
                  {maxRRStats.thresholds.map((item) => (
                    <div
                      key={item.threshold}
                      className="bg-surface-2 border border-border rounded-md p-3"
                    >
                      <div className="text-[10px] uppercase tracking-wide text-muted">
                        ≥ {item.threshold}R
                      </div>
                      <div className="font-mono-num text-lg mt-1">
                        {item.percentage.toFixed(0)}%
                      </div>
                      <div className="text-[10px] text-muted">
                        {item.count} recorded trades
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Research Library</CardTitle>
          </CardHeader>
          <CardContent>
            <ResearchLibrary
              savedFilters={savedFilters}
              snapshots={snapshots}
              onSaveQuery={(name) => saveFilter(name, filter)}
              onLoadQuery={(f) => setFilter(f.filter)}
              onDeleteQuery={deleteFilter}
              onTakeSnapshot={handleTakeSnapshot}
              onLoadSnapshot={(s) => setFilter(s.filter)}
              onDeleteSnapshot={deleteSnapshot}
            />
          </CardContent>
        </Card>

        {/* Overview */}
        <Card>
          <CardHeader>
            <CardTitle>Overview</CardTitle>
            <div className="ml-auto text-[11px] text-muted">
              {describeFilter(filter)}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
              <StatCard
                label="Trades"
                value={String(stats.trades)}
                sub={`${stats.sample.label} sample`}
              />
              <StatCard
                label="Win Rate"
                value={`${stats.winRate.toFixed(1)}%`}
                sub={`${stats.wins}W / ${stats.losses}L / ${stats.breakevens}BE`}
              />
              <StatCard
                label="Avg R"
                value={formatR(stats.avgR)}
                tone={stats.avgR >= 0 ? "positive" : "negative"}
                sub={`Median ${formatR(stats.medianR)}`}
              />
              <StatCard
                label="Net R"
                value={formatR(stats.netR)}
                tone={stats.netR >= 0 ? "positive" : "negative"}
              />
              <StatCard
                label="Expectancy"
                value={formatR(stats.expectancy)}
                tone={stats.expectancy >= 0 ? "positive" : "negative"}
                sub="per trade"
              />
              <StatCard
                label="Profit Factor"
                value={
                  stats.profitFactor === Infinity
                    ? "∞"
                    : stats.profitFactor.toFixed(2)
                }
              />
              <StatCard
                label="Max Drawdown"
                value={`-${stats.maxDrawdownR.toFixed(2)}R`}
                tone="negative"
                sub={`Peak-to-trough ${formatCurrency(stats.netPnl)}`}
              />
            </div>
            {stats.trades === 0 && (
              <div className="text-center text-muted text-sm py-8">
                No trades match this scope. Widen the filters or add trades
                first.
              </div>
            )}
          </CardContent>
        </Card>

        {/* What's working / hurting */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader>
              <CardTitle>What&apos;s Working</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {insights.working.length === 0 && (
                <div className="text-muted text-xs py-4">
                  No positive edges found in this scope yet.
                </div>
              )}
              {insights.working.map((i, idx) => (
                <div
                  key={idx}
                  className="flex gap-2.5 items-start bg-green-soft/50 border border-green/20 rounded-md px-3 py-2"
                >
                  <span className="text-green mt-0.5">▸</span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold">
                      {i.title}
                      {i.trades != null && (
                        <span className="ml-2 font-mono-num text-[10px] text-muted">
                          {i.trades} trades
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted leading-relaxed mt-0.5">
                      {i.detail}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>What&apos;s Hurting</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {insights.hurting.length === 0 && (
                <div className="text-muted text-xs py-4">
                  Nothing obviously hurting in this scope.
                </div>
              )}
              {insights.hurting.map((i, idx) => (
                <div
                  key={idx}
                  className="flex gap-2.5 items-start bg-red-soft border border-red/20 rounded-md px-3 py-2"
                >
                  <span className="text-red mt-0.5">▸</span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold">{i.title}</div>
                    <p className="text-[11px] text-muted leading-relaxed mt-0.5">
                      {i.detail}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Warnings & notes */}
        {(insights.warnings.length > 0 || insights.notes.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {insights.warnings.map((w, idx) => (
              <div
                key={`w-${idx}`}
                className="bg-amber/10 border border-amber/30 rounded-md px-4 py-3 text-[11px] text-muted leading-relaxed"
              >
                <span className="font-semibold text-amber">⚠ </span>
                {w.title}: {w.detail}
              </div>
            ))}
            {insights.notes.map((n, idx) => (
              <div
                key={`n-${idx}`}
                className="bg-surface-2 border border-border rounded-md px-4 py-3 text-[11px] text-muted leading-relaxed"
              >
                <span className="font-semibold text-foreground">
                  {n.title}:{" "}
                </span>
                {n.detail}
              </div>
            ))}
          </div>
        )}

        {/* Edge score + R distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Edge Quality Score</CardTitle>
            </CardHeader>
            <CardContent>
              <EdgeScoreCard trades={filtered} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>R Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <RDistribution trades={filtered} />
              <div className="text-[11px] text-muted mt-3 flex justify-between">
                <span>Worst {formatR(stats.worstR)}</span>
                <span>
                  Std dev {stats.stdDevR.toFixed(2)}R · Median{" "}
                  {formatR(stats.medianR)}
                </span>
                <span>Best {formatR(stats.bestR)}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Performance over time */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Cumulative R</CardTitle>
            </CardHeader>
            <CardContent>
              <CumulativeRChart trades={filtered} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Rolling Performance</CardTitle>
              <span className="ml-auto text-[11px] text-muted">
                window {rollingWindow}
              </span>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <RollingChart trades={filtered} window={rollingWindow} />
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-surface-2 border border-border rounded-md p-3">
                  <div className="text-[10px] uppercase tracking-wide text-muted">
                    First half
                  </div>
                  <div className="font-mono-num text-sm mt-1">
                    {stability.first.winRate.toFixed(0)}% WR ·{" "}
                    <span
                      className={
                        stability.first.avgR >= 0 ? "text-green" : "text-red"
                      }
                    >
                      {formatR(stability.first.avgR)}
                    </span>
                  </div>
                  <div className="text-[10px] text-muted mt-0.5">
                    {stability.first.trades} trades
                  </div>
                </div>
                <div className="bg-surface-2 border border-border rounded-md p-3">
                  <div className="text-[10px] uppercase tracking-wide text-muted">
                    Recent half
                  </div>
                  <div className="font-mono-num text-sm mt-1">
                    {stability.second.winRate.toFixed(0)}% WR ·{" "}
                    <span
                      className={
                        stability.second.avgR >= 0 ? "text-green" : "text-red"
                      }
                    >
                      {formatR(stability.second.avgR)}
                    </span>
                  </div>
                  <div className="text-[10px] text-muted mt-0.5">
                    {stability.second.trades} trades
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Condition research */}
        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle>Condition Analysis</CardTitle>
            <span className="text-[11px] text-muted">
              Present vs absent · click for impact details · sorted by impact
            </span>
          </CardHeader>
          <CardContent className="p-0">
            <ConditionEffects rows={conditions} onDrill={openDrill} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Condition Comparison</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="max-h-[480px] overflow-y-auto">
              <ResearchTable
                rows={conditionRows}
                onSelect={(r) => openDrill(r.label, r.trades ?? [])}
              />
            </div>
          </CardContent>
        </Card>

        {/* Strategy research */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Strategy × Instrument</CardTitle>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <div className="p-4">
                <StrategyMatrix
                  trades={filtered}
                  strategies={strategiesList}
                  minTrades={Math.max(
                    1,
                    Math.min(5, Math.floor(filtered.length / 6)),
                  )}
                  onDrill={openDrill}
                />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Strategy Performance</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[360px] overflow-y-auto">
                <ResearchTable
                  rows={segments.strategies}
                  onSelect={(r) => openDrill(r.label, r.trades ?? [])}
                  emptyText="No strategy data yet."
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Asset + session research */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Instrument Performance</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[300px] overflow-y-auto">
                <ResearchTable
                  rows={segments.instruments}
                  onSelect={(r) => openDrill(r.label, r.trades ?? [])}
                />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Asset Classes</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[300px] overflow-y-auto">
                <ResearchTable
                  rows={segments.assets}
                  onSelect={(r) => openDrill(r.label, r.trades ?? [])}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sessions / direction / timeframe */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Sessions</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[280px] overflow-y-auto">
                <ResearchTable
                  rows={segments.sessions}
                  onSelect={(r) => openDrill(r.label, r.trades ?? [])}
                />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Direction & Bias</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="max-h-[200px] overflow-y-auto">
                <ResearchTable
                  rows={segments.directions}
                  onSelect={(r) => openDrill(r.label, r.trades ?? [])}
                />
              </div>
              <div className="max-h-[200px] overflow-y-auto">
                <ResearchTable
                  rows={segments.htfBias}
                  onSelect={(r) => openDrill(r.label, r.trades ?? [])}
                />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Execution Timeframe</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[280px] overflow-y-auto">
                <ResearchTable
                  rows={segments.timeframes}
                  onSelect={(r) => openDrill(r.label, r.trades ?? [])}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quality research */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Setup Quality</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[280px] overflow-y-auto">
                <ResearchTable
                  rows={segments.setupQuality}
                  onSelect={(r) => openDrill(r.label, r.trades ?? [])}
                />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Execution vs Result</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="max-h-[200px] overflow-y-auto">
                <ResearchTable
                  rows={segments.executionQuality}
                  onSelect={(r) => openDrill(r.label, r.trades ?? [])}
                />
              </div>
              <div className="text-[11px] text-muted leading-relaxed">
                A great setup can still be ruined in execution — and a lucky
                entry is not a repeatable edge. Compare setup quality against
                execution quality to find where you actually lose edge.
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RR model research */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Planned RR Model</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[280px] overflow-y-auto">
                <ResearchTable
                  rows={segments.plannedRR}
                  onSelect={(r) => openDrill(r.label, r.trades ?? [])}
                />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Realized RR Outcomes</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[280px] overflow-y-auto">
                <ResearchTable
                  rows={segments.realizedRR}
                  onSelect={(r) => openDrill(r.label, r.trades ?? [])}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Good loss / bad win + failure research */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Good Loss vs Bad Win</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                {quadrants.map((q) => (
                  <button
                    key={q.label}
                    onClick={() => openDrill(q.label, q.trades)}
                    className={cn(
                      "bg-surface-2 border rounded-md p-3 flex flex-col gap-1 text-left transition-colors",
                      (q.label.startsWith("Good") || q.label === "Bad Win") &&
                        "border-border hover:border-foreground/30",
                      q.label === "Bad Win" && "bg-amber/10",
                    )}
                  >
                    <span className="text-[11px] text-muted uppercase tracking-wide">
                      {q.label}
                    </span>
                    <span className="text-xl font-semibold font-mono-num">
                      {q.trades.length}
                    </span>
                    {q.trades.length > 0 && (
                      <span
                        className={cn(
                          "text-[11px] font-mono-num",
                          q.analysis.avgR >= 0 ? "text-green" : "text-red",
                        )}
                      >
                        {formatR(q.analysis.avgR)} avg
                      </span>
                    )}
                    {q.trades.length === 0 && (
                      <span className="text-[11px] text-muted">none</span>
                    )}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-muted mt-3 leading-relaxed">
                A win you wouldn&apos;t take again (Bad Win) is luck wearing a
                disguise. A loss you would (Good Loss) means the setup was fine
                — the problem is management, timing, or exits.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Why Am I Losing?</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {failures.length === 0 && (
                <div className="text-muted text-sm py-4 text-center">
                  No losses recorded yet.
                </div>
              )}
              {failures.map((f) => (
                <button
                  key={f.reason}
                  onClick={() => openDrill(f.reason, f.trades)}
                  className="flex items-center gap-3 text-left group"
                >
                  <span className="w-40 shrink-0 text-xs text-muted group-hover:text-foreground truncate">
                    {f.reason}
                  </span>
                  <div className="flex-1 h-5 bg-surface-2 rounded overflow-hidden">
                    <div
                      className="h-full bg-red/70 rounded group-hover:bg-red"
                      style={{
                        width: `${(f.trades.length / maxFailure) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="w-6 text-right text-xs font-mono-num text-muted">
                    {f.trades.length}
                  </span>
                  <span className="w-14 text-right text-[11px] font-mono-num text-red">
                    {formatR(f.analysis.avgR)}
                  </span>
                </button>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Combinations */}
        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle>Condition Combinations</CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-muted">Min trades</span>
              <Segmented
                options={COMBO_MIN_OPTIONS.map((v) => ({ value: v, label: v }))}
                value={comboMin}
                onChange={setComboMin}
              />
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="max-h-[360px] overflow-y-auto">
              <ResearchTable
                rows={comboRows}
                onSelect={(r) => openDrill(r.label, r.trades ?? [])}
                emptyText={`No co-occurring conditions with ≥ ${comboMin} trades in this scope.`}
              />
            </div>
            <p className="text-[10px] text-muted">
              Pairs of conditions that co-occur in your data. A combo is only as
              trustworthy as the smaller sample — and overlapping conditions can
              inflate each other.
            </p>
          </CardContent>
        </Card>

        {/* Disclaimer */}
        <div className="bg-surface-2 border border-border rounded-md px-4 py-3 text-[11px] text-muted leading-relaxed">
          Observed performance shows <b>association, not causation</b>. Small
          samples, a changing market, and your own improvement over time all
          influence these numbers. Use this research to form hypotheses to test
          — not to predict the next trade.
        </div>
      </div>

      <ResearchDrilldown
        drilldown={drilldown}
        onClose={() => setDrilldown(null)}
      />
    </div>
  );
}
