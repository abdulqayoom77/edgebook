import { Trade } from "@/types/trade";
import { analyzeSet, edgeScore, analyzeCombinations, sortByDate } from "./engine";
import { CONDITION_SPECS, evaluateConditions } from "./conditions";
import { describeFilter } from "./filters";
import { ResearchFilter, SnapshotSummary } from "./types";

export function buildFilteredCsv(trades: Trade[]): Record<string, unknown>[] {
  return sortByDate(trades).map((t) => ({
    id: t.id,
    date: t.date,
    time: t.time,
    symbol: t.symbol,
    assetClass: t.assetClass,
    direction: t.direction,
    session: t.session,
    strategyId: t.strategyId ?? "",
    entry: t.entry,
    stopLoss: t.stopLoss,
    takeProfit: t.takeProfit,
    exitPrice: t.exitPrice ?? "",
    status: t.status,
    result: t.result,
    pnl: t.pnl,
    rMultiple: t.rMultiple,
    plannedRR: t.plannedRR,
    realizedRR: t.realizedRR,
    entryQuality: t.entryQuality,
    executionQuality: t.executionQuality ?? "",
    htfAlignment: t.htfAlignment ?? "",
    htfTimeframe: t.htfTimeframe ?? "",
    executionTimeframe: t.executionTimeframe ?? "",
    orderBlocks: t.orderBlocks,
    confirmations: t.confirmations,
    liquidityEvents: t.liquidityEvents,
    setupTags: t.setupTags,
    customTags: t.customTags,
    inducement: t.inducement ?? "",
    liquidityTaken: t.liquidityTaken ?? "",
    structureLocation: t.structureLocation ?? "",
    failureReasons: t.failureReasons,
    wouldTakeAgain: t.wouldTakeAgain ?? "",
  }));
}

export function buildSummaryText(trades: Trade[], filter: ResearchFilter, scopeLabel: string): string {
  const a = analyzeSet(trades);
  const edge = edgeScore(trades);
  const lines: string[] = [];
  lines.push(`TRADE RESEARCH SUMMARY — ${scopeLabel}`);
  lines.push(`Scope: ${describeFilter(filter)}`);
  lines.push("────────────────────────────────────────");
  lines.push(`Trades: ${a.trades} (${a.sample.label.toLowerCase()} sample)`);
  lines.push(`Win rate: ${a.winRate.toFixed(1)}% | Net R: ${a.netR >= 0 ? "+" : ""}${a.netR.toFixed(2)}R | Avg R: ${a.avgR >= 0 ? "+" : ""}${a.avgR.toFixed(2)}R`);
  lines.push(`Expectancy: ${a.expectancy >= 0 ? "+" : ""}${a.expectancy.toFixed(2)}R/trade | Profit factor: ${a.profitFactor === Infinity ? "∞" : a.profitFactor.toFixed(2)}`);
  lines.push(`Max drawdown: -${a.maxDrawdownR.toFixed(2)}R | Edge score: ${edge.total}/100 (${edge.grade})`);
  lines.push("");
  lines.push("Edge score breakdown:");
  for (const c of edge.components) {
    lines.push(`  • ${c.label}: ${c.score}/${c.max} — ${c.note}`);
  }
  lines.push("");
  lines.push(`Observed performance shows association, not causation. Results are descriptive of your journal.`);

  const conditions = evaluateConditions(trades, 3).slice(0, 8);
  if (conditions.length) {
    lines.push("");
    lines.push("TOP CONDITIONS BY IMPACT (present vs absent):");
    for (const c of conditions) {
      if (!c.impact.usable) continue;
      const d = c.impact.avgRDelta;
      lines.push(
        `  ${d >= 0 ? "+" : ""}${d.toFixed(2)}R — ${c.presentLabel} (${c.presentAnalysis.trades}) vs ${c.absentLabel} (${c.absentAnalysis.trades})`
      );
    }
  }

  const combos = analyzeCombinations(trades, CONDITION_SPECS, 5).slice(0, 5);
  if (combos.length) {
    lines.push("");
    lines.push("TOP COMBINATIONS:");
    for (const c of combos) {
      lines.push(`  ${c.label} — ${c.analysis.trades} trades, net ${c.analysis.netR >= 0 ? "+" : ""}${c.analysis.netR.toFixed(2)}R`);
    }
  }

  return lines.join("\n");
}

export function buildSnapshotSummary(trades: Trade[]): SnapshotSummary {
  const a = analyzeSet(trades);
  const edge = edgeScore(trades);
  const conditions = evaluateConditions(trades, 3).filter((c) => c.impact.usable).slice(0, 5);
  const combos = analyzeCombinations(trades, CONDITION_SPECS, 3).slice(0, 5);
  return {
    totalTrades: a.trades,
    sample: a.sample.label,
    winRate: a.winRate,
    avgR: a.avgR,
    netR: a.netR,
    expectancy: a.expectancy,
    profitFactor: a.profitFactor,
    maxDrawdownR: a.maxDrawdownR,
    edgeScore: edge.total,
    edgeGrade: edge.grade,
    topConditions: conditions.map((c) => ({
      label: c.presentLabel,
      trades: c.presentAnalysis.trades,
      avgR: c.presentAnalysis.avgR,
      netR: c.presentAnalysis.netR,
      winRate: c.presentAnalysis.winRate,
    })),
    topCombos: combos.map((c) => ({ label: c.label, trades: c.analysis.trades, netR: c.analysis.netR })),
  };
}