import { Trade } from "@/types/trade";
import { analyzeSet, qualityQuadrants, sortByDate } from "./engine";
import { CombinationRow, ConditionRow } from "./types";

export interface Insight {
  kind: "edge" | "avoid" | "combo" | "stability" | "quality" | "warning" | "note";
  title: string;
  detail: string;
  trades?: number;
}

export interface InsightReport {
  working: Insight[];
  hurting: Insight[];
  warnings: Insight[];
  notes: Insight[];
}

function fmtR(value: number): string {
  return `${value > 0 ? "+" : ""}${value.toFixed(2)}R`;
}

/** Deterministic, data-only insights. No AI, no predictions — just what the journal says. */
export function buildInsights(
  trades: Trade[],
  conditionRows: ConditionRow[],
  combos: CombinationRow[],
  minTrades: number
): InsightReport {
  const report: InsightReport = { working: [], hurting: [], warnings: [], notes: [] };
  const total = trades.length;

  if (total < 10) {
    report.warnings.push({
      kind: "warning",
      title: "Very small sample",
      detail: `${total} trade${total === 1 ? "" : "s"}. Everything below is descriptive, not conclusive. Re-run this research after more trades.`,
      trades: total,
    });
  } else if (total < 30) {
    report.warnings.push({
      kind: "warning",
      title: "Small sample",
      detail: `${total} trades — patterns here are suggestive but could be noise.`,
      trades: total,
    });
  }

  const edges = conditionRows
    .filter((r) => r.presentAnalysis.trades >= minTrades && r.presentAnalysis.avgR > 0.1)
    .filter((r) => (r.impact.usable ? r.impact.avgRDelta > 0.05 : true))
    .sort((a, b) => b.presentAnalysis.avgR - a.presentAnalysis.avgR)
    .slice(0, 3);

  for (const e of edges) {
    const a = e.presentAnalysis;
    report.working.push({
      kind: "edge",
      title: e.presentLabel,
      detail: `${a.trades} trades avg ${fmtR(a.avgR)} (net ${fmtR(a.netR)}, ${a.winRate.toFixed(0)}% WR) — ${e.impact.usable ? `vs ${fmtR(e.absentAnalysis.avgR)} without` : "no usable comparison yet"}.`,
      trades: a.trades,
    });
  }

  const avoids = conditionRows
    .filter((r) => r.presentAnalysis.trades >= minTrades && r.presentAnalysis.avgR < -0.05)
    .filter((r) => (r.impact.usable ? r.impact.avgRDelta < -0.05 : true))
    .sort((a, b) => a.presentAnalysis.avgR - b.presentAnalysis.avgR)
    .slice(0, 3);

  for (const e of avoids) {
    const a = e.presentAnalysis;
    report.hurting.push({
      kind: "avoid",
      title: e.presentLabel,
      detail: `${a.trades} trades avg ${fmtR(a.avgR)} — appears to hurt results when present. Treat as a warning flag, not a law.`,
      trades: a.trades,
    });
  }

  for (const c of combos.slice(0, 2)) {
    report.working.push({
      kind: "combo",
      title: c.label,
      detail: `${c.analysis.trades} trades avg ${fmtR(c.analysis.avgR)} (net ${fmtR(c.analysis.netR)}).`,
      trades: c.analysis.trades,
    });
  }

  const quadrants = qualityQuadrants(trades);
  const badWin = quadrants.find((q) => q.label === "Bad Win");
  const goodLoss = quadrants.find((q) => q.label === "Good Loss");
  if (badWin && badWin.trades.length > 0) {
    report.hurting.push({
      kind: "quality",
      title: `${badWin.trades.length} “bad win${badWin.trades.length > 1 ? "s" : ""}”`,
      detail: "Winners you said you would NOT take again as-is. These may be luck masking a flawed setup.",
      trades: badWin.trades.length,
    });
  }
  if (goodLoss && goodLoss.trades.length > 0) {
    report.notes.push({
      kind: "quality",
      title: `${goodLoss.trades.length} “good loss${goodLoss.trades.length > 1 ? "es" : ""}”`,
      detail: "Losers you rated as worth repeating. The setup was right — look at exit timing / management.",
      trades: goodLoss.trades.length,
    });
  }

  const all = analyzeSet(trades);
  if (all.trades >= 4) {
    const sorted = sortByDate(trades);
    const mid = Math.floor(sorted.length / 2);
    const first = analyzeSet(sorted.slice(0, mid));
    const second = analyzeSet(sorted.slice(mid));
    if (first.trades >= 2 && second.trades >= 2) {
      report.notes.push({
        kind: "stability",
        title: "Early vs recent half",
        detail: `First half avg ${fmtR(first.avgR)} (${first.winRate.toFixed(0)}% WR) → recent half avg ${fmtR(second.avgR)} (${second.winRate.toFixed(0)}% WR). ${first.avgR - second.avgR > 0.5 ? "Recent performance has faded." : second.avgR - first.avgR > 0.5 ? "Recent performance is improving." : "Performance is holding steady."}`,
        trades: all.trades,
      });
    }
  }

  return report;
}