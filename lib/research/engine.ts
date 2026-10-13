import { Trade } from "@/types/trade";
import {
  CombinationRow,
  ConditionImpact,
  ConditionRow,
  ConditionSpec,
  EdgeScore,
  EdgeScoreComponent,
  RDistributionRow,
  RollingPoint,
  SampleStrength,
  SegmentRow,
  SetAnalysis,
} from "./types";

/** Cancelled trades never filled a real position — exclude from research. */
export function analysisPool(trades: Trade[]): Trade[] {
  return trades.filter((t) => t.status !== "Cancelled");
}

export function sortByDate(trades: Trade[]): Trade[] {
  return [...trades].sort(
    (a, b) =>
      new Date(a.date + "T" + (a.time || "00:00")).getTime() -
      new Date(b.date + "T" + (b.time || "00:00")).getTime(),
  );
}

export function sampleStrength(n: number): SampleStrength {
  if (n < 10) {
    return {
      n,
      label: "Very small",
      tone: "error",
      note: "Too few trades to draw reliable conclusions.",
    };
  }
  if (n < 30) {
    return {
      n,
      label: "Small",
      tone: "warn",
      note: "Suggestive but not conclusive.",
    };
  }
  if (n < 100) {
    return {
      n,
      label: "Moderate",
      tone: "ok",
      note: "Starting to be meaningful.",
    };
  }
  return {
    n,
    label: "Large",
    tone: "good",
    note: "Reliable sample for this journal.",
  };
}

export function calculateWinRate(trades: Trade[]): number {
  if (trades.length === 0) return 0;
  return (trades.filter((t) => t.pnl > 0).length / trades.length) * 100;
}

export function calculateAverageR(trades: Trade[]): number {
  if (trades.length === 0) return 0;
  return trades.reduce((s, t) => s + t.rMultiple, 0) / trades.length;
}

export interface MaxRRAnalysis {
  totalTrades: number;
  recordedTrades: number;
  average: number;
  median: number;
  thresholds: { threshold: number; count: number; percentage: number }[];
}

export function analyzeMaxRR(trades: Trade[]): MaxRRAnalysis {
  const pool = analysisPool(trades);
  const values = pool.flatMap((t) =>
    typeof t.maxRR === "number" && Number.isFinite(t.maxRR) ? [t.maxRR] : [],
  );
  const average = values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const medianValue =
    sorted.length === 0
      ? 0
      : sorted.length % 2
        ? sorted[middle]
        : (sorted[middle - 1] + sorted[middle]) / 2;
  const thresholds = [1, 2, 3, 4, 5].map((threshold) => {
    const count = values.filter((value) => value >= threshold).length;
    return {
      threshold,
      count,
      percentage: values.length ? (count / values.length) * 100 : 0,
    };
  });
  return {
    totalTrades: pool.length,
    recordedTrades: values.length,
    average,
    median: medianValue,
    thresholds,
  };
}

export function calculateExpectancy(trades: Trade[]): number {
  return calculateAverageR(trades);
}

export function calculateProfitFactor(trades: Trade[]): number {
  let grossWin = 0;
  let grossLoss = 0;
  for (const t of trades) {
    if (t.pnl > 0) grossWin += t.pnl;
    else if (t.pnl < 0) grossLoss += Math.abs(t.pnl);
  }
  if (grossLoss === 0) return grossWin > 0 ? Infinity : 0;
  return grossWin / grossLoss;
}

export function calculateNetR(trades: Trade[]): number {
  return trades.reduce((s, t) => s + t.rMultiple, 0);
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const variance =
    values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/** Max peak-to-trough decline in cumulative R (chronological). */
export function calculateMaxDrawdown(trades: Trade[]): number {
  let peak = 0;
  let cum = 0;
  let maxDD = 0;
  for (const t of sortByDate(trades)) {
    cum += t.rMultiple;
    if (cum > peak) peak = cum;
    const dd = peak - cum;
    if (dd > maxDD) maxDD = dd;
  }
  return maxDD;
}

export function analyzeSet(trades: Trade[]): SetAnalysis {
  const pool = analysisPool(trades);
  const n = pool.length;
  const wins = pool.filter((t) => t.pnl > 0);
  const losses = pool.filter((t) => t.pnl < 0);
  const breakevens = pool.filter((t) => t.pnl === 0);

  const rValues = pool.map((t) => t.rMultiple);
  const maxRRValues = pool
    .map((t) => t.maxRR)
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  const netR = rValues.reduce((s, v) => s + v, 0);
  const netPnl = pool.reduce((s, t) => s + t.pnl, 0);

  let grossWin = 0;
  let grossLoss = 0;
  for (const t of pool) {
    if (t.pnl > 0) grossWin += t.pnl;
    else if (t.pnl < 0) grossLoss += Math.abs(t.pnl);
  }
  const profitFactor =
    grossLoss === 0 ? (grossWin > 0 ? Infinity : 0) : grossWin / grossLoss;

  return {
    trades: n,
    wins: wins.length,
    losses: losses.length,
    breakevens: breakevens.length,
    winRate: n ? (wins.length / n) * 100 : 0,
    avgWinR: wins.length
      ? wins.reduce((s, t) => s + t.rMultiple, 0) / wins.length
      : 0,
    avgLossR: losses.length
      ? losses.reduce((s, t) => s + t.rMultiple, 0) / losses.length
      : 0,
    avgR: n ? netR / n : 0,
    medianR: median(rValues),
    stdDevR: stdDev(rValues),
    bestR: rValues.length ? Math.max(...rValues) : 0,
    worstR: rValues.length ? Math.min(...rValues) : 0,
    netR,
    netPnl,
    expectancy: n ? netR / n : 0,
    profitFactor,
    maxDrawdownR: calculateMaxDrawdown(pool),
    maxRRRecorded: maxRRValues.length,
    averageMaxRR: maxRRValues.length
      ? maxRRValues.reduce((sum, value) => sum + value, 0) / maxRRValues.length
      : null,
    medianMaxRR: maxRRValues.length ? median(maxRRValues) : null,
    highestMaxRR: maxRRValues.length ? Math.max(...maxRRValues) : null,
    sample: sampleStrength(n),
  };
}

export function rDistribution(trades: Trade[]): RDistributionRow[] {
  const buckets: { label: string; from: number; to: number }[] = [
    { label: "≤ -2R", from: -Infinity, to: -2 },
    { label: "-1 to -2R", from: -2, to: -1 },
    { label: "-1R to 0", from: -1, to: 0 },
    { label: "0 (BE)", from: 0, to: 0 },
    { label: "0 to +1R", from: 0, to: 1 },
    { label: "+1 to +2R", from: 1, to: 2 },
    { label: "+2 to +3R", from: 2, to: 3 },
    { label: "≥ +3R", from: 3, to: Infinity },
  ];
  const counts = buckets.map((b) => ({ ...b, count: 0 }));
  for (const t of analysisPool(trades)) {
    const r = t.rMultiple;
    for (const b of counts) {
      const lo =
        b.from === 0 && b.to === 0
          ? r === 0
          : r >= b.from && (b.to === Infinity ? true : r < b.to);
      const isZero = b.from === 0 && b.to === 0;
      if (isZero ? r === 0 : lo) {
        b.count++;
        break;
      }
    }
  }
  return counts;
}

export function rollingMetric(
  trades: Trade[],
  window: number,
  metric: "expectancy" | "winRate",
): RollingPoint[] {
  const sorted = sortByDate(analysisPool(trades));
  const points: RollingPoint[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const from = Math.max(0, i - window + 1);
    const slice = sorted.slice(from, i + 1);
    const n = slice.length;
    if (n === 0) continue;
    const value =
      metric === "expectancy"
        ? slice.reduce((s, t) => s + t.rMultiple, 0) / n
        : (slice.filter((t) => t.pnl > 0).length / n) * 100;
    points.push({ index: i + 1, date: sorted[i].date, value });
  }
  return points;
}

export function splitStability(trades: Trade[]): {
  first: SetAnalysis;
  second: SetAnalysis;
} {
  const sorted = sortByDate(analysisPool(trades));
  const mid = Math.floor(sorted.length / 2);
  return {
    first: analyzeSet(sorted.slice(0, mid)),
    second: analyzeSet(sorted.slice(mid)),
  };
}

/** Transparent 0–100 Edge Score built from explicit components. */
export function edgeScore(trades: Trade[]): EdgeScore {
  const a = analyzeSet(trades);
  const n = a.trades;

  const sampleScore = n < 10 ? 2 : n < 30 ? 8 : n < 100 ? 15 : 20;
  const sampleNote =
    n < 10
      ? "Very small sample"
      : n < 30
        ? "Small sample"
        : n < 100
          ? "Moderate sample"
          : "Large sample";

  const winRateScore = Math.max(0, Math.min(15, a.winRate * 0.25));
  const winRateNote = `${a.winRate.toFixed(1)}% win rate`;

  const avgRScore = Math.max(0, Math.min(20, a.avgR * 10));
  const avgRNote = `${a.avgR.toFixed(2)}R average`;

  const expectancyScore = Math.max(0, Math.min(20, a.expectancy * 15));
  const expectancyNote = `${a.expectancy.toFixed(2)}R expected per trade`;

  const pfScore =
    a.profitFactor === Infinity
      ? 15
      : a.profitFactor >= 2
        ? 15
        : a.profitFactor >= 1.5
          ? 12
          : a.profitFactor >= 1
            ? 8
            : a.profitFactor > 0
              ? 3
              : 0;
  const pfNote =
    a.profitFactor === Infinity
      ? "No losses"
      : `Profit factor ${a.profitFactor.toFixed(2)}`;

  const ddScore =
    a.maxDrawdownR <= 3
      ? 10
      : a.maxDrawdownR <= 6
        ? 6
        : a.maxDrawdownR <= 10
          ? 3
          : 0;
  const ddNote = `Max drawdown ${a.maxDrawdownR.toFixed(1)}R`;

  const components: EdgeScoreComponent[] = [
    { label: "Sample Size", score: sampleScore, max: 20, note: sampleNote },
    { label: "Win Rate", score: winRateScore, max: 15, note: winRateNote },
    { label: "Avg R", score: avgRScore, max: 20, note: avgRNote },
    {
      label: "Expectancy",
      score: expectancyScore,
      max: 20,
      note: expectancyNote,
    },
    { label: "Profit Factor", score: pfScore, max: 15, note: pfNote },
    { label: "Max Drawdown", score: ddScore, max: 10, note: ddNote },
  ];

  const total = components.reduce((s, c) => s + c.score, 0);
  const grade =
    total >= 80
      ? "S"
      : total >= 65
        ? "A"
        : total >= 50
          ? "B"
          : total >= 35
            ? "C"
            : "D";

  return { total, grade, components };
}

/** Compare two analyses — where the difference actually sits. */
export function compareConditions(
  present: SetAnalysis,
  absent: SetAnalysis,
): ConditionImpact {
  const usable = present.trades >= 3 && absent.trades >= 3;
  const avgRDelta = present.avgR - absent.avgR;
  const winRateDelta = present.winRate - absent.winRate;
  const netRDelta =
    present.netR / Math.max(1, present.trades) -
    absent.netR / Math.max(1, absent.trades);

  if (!usable) {
    return {
      usable,
      verdict: "Insufficient data",
      tone: "muted",
      avgRDelta,
      winRateDelta,
      netRDelta,
    };
  }

  let verdict: ConditionImpact["verdict"];
  let tone: ConditionImpact["tone"];
  if (avgRDelta >= 0.3) {
    verdict = "Strongly positive";
    tone = "positive";
  } else if (avgRDelta >= 0.05) {
    verdict = "Positive";
    tone = "positive";
  } else if (avgRDelta > -0.05) {
    verdict = "Little measurable";
    tone = "neutral";
  } else {
    verdict = "Negative";
    tone = "negative";
  }
  return { usable, verdict, tone, avgRDelta, winRateDelta, netRDelta };
}

function segment(
  trades: Trade[],
  key: (t: Trade) => string,
  label: (key: string) => string,
): SegmentRow[] {
  const map = new Map<string, Trade[]>();
  for (const t of trades) {
    const k = key(t);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(t);
  }
  return [...map.entries()]
    .map(([k, list]) => ({
      key: k,
      label: label(k),
      analysis: analyzeSet(list),
      trades: list,
    }))
    .sort((a, b) => b.analysis.netR - a.analysis.netR);
}

export function analyzeStrategy(
  trades: Trade[],
  strategies: { id: string; name: string }[],
): SegmentRow[] {
  const byId = new Map(strategies.map((s) => [s.id, s.name]));
  return segment(
    trades,
    (t) => t.strategyId ?? "none",
    (k) => byId.get(k) ?? "No strategy",
  );
}

export function analyzeInstrument(trades: Trade[]): SegmentRow[] {
  return segment(
    trades,
    (t) => t.symbol,
    (k) => k,
  );
}

export function analyzeAssetClass(trades: Trade[]): SegmentRow[] {
  return segment(
    trades,
    (t) => t.assetClass,
    (k) => k,
  );
}

export function analyzeSession(trades: Trade[]): SegmentRow[] {
  return segment(
    trades,
    (t) => t.session ?? "Other",
    (k) => k,
  );
}

export function analyzeDirection(trades: Trade[]): SegmentRow[] {
  return segment(
    trades,
    (t) => t.direction,
    (k) => k,
  );
}

export function analyzeTimeframe(trades: Trade[]): SegmentRow[] {
  return segment(
    trades,
    (t) => t.executionTimeframe ?? "Unknown",
    (k) => k,
  );
}

export function analyzeHtfBias(trades: Trade[]): SegmentRow[] {
  return segment(
    trades,
    (t) => t.htfBias,
    (k) => k,
  );
}

export function analyzeSetupQuality(trades: Trade[]): SegmentRow[] {
  return segment(
    trades,
    (t) => t.entryQuality,
    (k) => k,
  );
}

export function analyzeExecutionQuality(trades: Trade[]): SegmentRow[] {
  return segment(
    trades,
    (t) => t.executionQuality ?? "Unrated",
    (k) => k,
  );
}

export function analyzeCategory(trades: Trade[]): SegmentRow[] {
  return segment(
    trades,
    (t) => t.category,
    (k) => k,
  );
}

/** RR-model research: planned reward:risk vs realized. */
export function analyzePlannedRR(
  trades: Trade[],
  buckets: { label: string; test: (r: number) => boolean }[],
): SegmentRow[] {
  const rows: SegmentRow[] = [];
  for (const b of buckets) {
    const list = trades.filter((t) => b.test(t.plannedRR));
    if (list.length)
      rows.push({
        key: b.label,
        label: b.label,
        analysis: analyzeSet(list),
        trades: list,
      });
  }
  return rows.sort((a, b) => b.analysis.netR - a.analysis.netR);
}

/** "What would have happened" angle — realized RR vs realized outcome buckets. */
export function analyzeRealizedRR(trades: Trade[]): SegmentRow[] {
  const buckets = [
    { label: "-1R (SL hit)", test: (r: number) => r <= -0.99 },
    { label: "Break-even area", test: (r: number) => r > -0.99 && r < 0.5 },
    { label: "+0.5 to +1R", test: (r: number) => r >= 0.5 && r < 1 },
    { label: "+1 to +2R", test: (r: number) => r >= 1 && r < 2 },
    { label: "+2 to +3R", test: (r: number) => r >= 2 && r < 3 },
    { label: "≥ +3R", test: (r: number) => r >= 3 },
  ];
  const rows: SegmentRow[] = [];
  for (const b of buckets) {
    const list = trades.filter((t) => b.test(t.realizedRR));
    if (list.length)
      rows.push({
        key: b.label,
        label: b.label,
        analysis: analyzeSet(list),
        trades: list,
      });
  }
  return rows.sort((a, b) => b.analysis.netR - a.analysis.netR);
}

/** Condition combinations — pairs of co-occurring conditions from the spec pool. */
export function analyzeCombinations(
  trades: Trade[],
  specs: ConditionSpec[],
  minTrades: number,
): CombinationRow[] {
  const rows: CombinationRow[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < specs.length; i++) {
    for (let j = i + 1; j < specs.length; j++) {
      const a = specs[i];
      const b = specs[j];
      const key = [a.id, b.id].sort().join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      const list = trades.filter((t) => a.test(t) && b.test(t));
      if (list.length < minTrades) continue;
      rows.push({
        key,
        label: `${a.label} + ${b.label}`,
        tags: [a.label, b.label],
        analysis: analyzeSet(list),
        trades: list,
      });
    }
  }
  return rows.sort((x, y) => y.analysis.netR - x.analysis.netR);
}

/** Strategy × instrument matrix. Empty cell when fewer than `minTrades` trades. */
export function strategyInstrumentMatrix(
  trades: Trade[],
  strategies: { id: string; name: string }[],
  minTrades: number,
): {
  strategies: { id: string; name: string }[];
  symbols: string[];
  cells: Record<string, Record<string, SetAnalysis>>;
} {
  const symbols = [...new Set(trades.map((t) => t.symbol))].sort();
  const byKey = new Map<string, Trade[]>();
  for (const t of trades) {
    const key = `${t.strategyId ?? "none"}::${t.symbol}`;
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key)!.push(t);
  }
  const cells: Record<string, Record<string, SetAnalysis>> = {};
  for (const s of strategies) {
    cells[s.id] = {};
    for (const sym of symbols) {
      const list = byKey.get(`${s.id}::${sym}`) ?? [];
      if (list.length >= minTrades) cells[s.id][sym] = analyzeSet(list);
    }
  }
  return { strategies, symbols, cells };
}

export interface GoodLossBadWin {
  label: string;
  trades: Trade[];
  analysis: SetAnalysis;
}

/** 2×2 execution-vs-outcome quality research. */
export function qualityQuadrants(trades: Trade[]): GoodLossBadWin[] {
  const isGood = (t: Trade) =>
    t.wouldTakeAgain === "YES" || t.wouldTakeAgain === "CONDITIONAL";
  const isBad = (t: Trade) => t.wouldTakeAgain === "NO";
  const quadrant = (
    label: string,
    pred: (t: Trade) => boolean,
  ): GoodLossBadWin => {
    const list = trades.filter(pred);
    return { label, trades: list, analysis: analyzeSet(list) };
  };
  return [
    quadrant("Good Win", (t) => t.pnl > 0 && isGood(t)),
    quadrant("Bad Win", (t) => t.pnl > 0 && isBad(t)),
    quadrant("Good Loss", (t) => t.pnl <= 0 && isGood(t)),
    quadrant("Bad Loss", (t) => t.pnl <= 0 && isBad(t)),
  ];
}

export interface FailureRow {
  reason: string;
  trades: Trade[];
  analysis: SetAnalysis;
}

export function analyzeFailureReasons(trades: Trade[]): FailureRow[] {
  const map = new Map<string, Trade[]>();
  for (const t of trades) {
    if (t.pnl >= 0) continue;
    for (const reason of t.failureReasons) {
      if (!map.has(reason)) map.set(reason, []);
      map.get(reason)!.push(t);
    }
  }
  return [...map.entries()]
    .map(([reason, list]) => ({
      reason,
      trades: list,
      analysis: analyzeSet(list),
    }))
    .sort((a, b) => b.trades.length - a.trades.length);
}

export function isPositiveEdge(row: ConditionRow, minTrades: number): boolean {
  return (
    row.presentAnalysis.trades >= minTrades &&
    row.presentAnalysis.avgR > 0.05 &&
    (row.impact.usable ? row.impact.avgRDelta > 0.05 : true)
  );
}

export function isNegativeEdge(row: ConditionRow, minTrades: number): boolean {
  return (
    row.presentAnalysis.trades >= minTrades &&
    row.presentAnalysis.avgR < -0.05 &&
    (row.impact.usable ? row.impact.avgRDelta < -0.05 : true)
  );
}
