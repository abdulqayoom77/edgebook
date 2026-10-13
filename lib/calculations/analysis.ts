import { AssetClass, ASSET_CLASS_LABELS } from "@/types/instrument";
import { Trade } from "@/types/trade";
import { computeStats } from "./stats";
import { formatR } from "./trade";

export interface EvalRow {
  label: string;
  trades: number;
  wins: number;
  losses: number;
  winRate: number;
  netPnl: number;
  netR: number;
  avgR: number;
  profitFactor: number;
}

export function evalRow(label: string, subset: Trade[]): EvalRow {
  const s = computeStats(subset);
  return {
    label,
    trades: subset.length,
    wins: s.wins,
    losses: s.losses,
    winRate: s.winRate,
    netPnl: s.netPnl,
    netR: s.netR,
    avgR: s.avgR,
    profitFactor: s.profitFactor,
  };
}

export function allTagNames(t: Trade): string[] {
  return [...t.orderBlocks, ...t.confirmations, ...t.liquidityEvents, ...t.setupTags, ...t.customTags];
}

export function computeAssetPerformance(trades: Trade[]): EvalRow[] {
  const map = new Map<string, Trade[]>();
  for (const t of trades) {
    if (!map.has(t.symbol)) map.set(t.symbol, []);
    map.get(t.symbol)!.push(t);
  }
  return [...map.entries()]
    .map(([symbol, list]) => evalRow(symbol, list))
    .sort((a, b) => b.netR - a.netR);
}

export function computeAssetClassPerformance(trades: Trade[]): EvalRow[] {
  const classes: AssetClass[] = ["FOREX", "METALS", "CRYPTO", "INDEX", "STOCK", "FUTURES", "OTHER"];
  return classes
    .map((c) => {
      const subset = trades.filter((t) => t.assetClass === c);
      return subset.length ? evalRow(ASSET_CLASS_LABELS[c], subset) : null;
    })
    .filter((x): x is EvalRow => x !== null)
    .sort((a, b) => b.netR - a.netR);
}

export interface StrategyAssetCell {
  strategyId: string;
  strategyName: string;
  symbol: string;
  trades: number;
  netR: number;
  winRate: number;
  avgR: number;
}

export function computeStrategyAssetMatrix(trades: Trade[], strategies: { id: string; name: string }[]): StrategyAssetCell[] {
  const rows: StrategyAssetCell[] = [];
  for (const strat of strategies) {
    const stratTrades = trades.filter((t) => t.strategyId === strat.id);
    const bySymbol = new Map<string, Trade[]>();
    for (const t of stratTrades) {
      if (!bySymbol.has(t.symbol)) bySymbol.set(t.symbol, []);
      bySymbol.get(t.symbol)!.push(t);
    }
    for (const [symbol, list] of bySymbol) {
      const s = computeStats(list);
      rows.push({
        strategyId: strat.id,
        strategyName: strat.name,
        symbol,
        trades: list.length,
        netR: s.netR,
        winRate: s.winRate,
        avgR: s.avgR,
      });
    }
  }
  return rows.sort((a, b) => b.netR - a.netR);
}

export interface ComboRow {
  combo: string;
  trades: number;
  winRate: number;
  avgR: number;
  netR: number;
}

/** Find co-occurring tag pairs and evaluate them. Tags come from the setup/confirmation/liquidity/custom model. */
export function computeConditionCombos(trades: Trade[], minTrades = 2): ComboRow[] {
  const buckets = new Map<string, Trade[]>();
  for (const t of trades) {
    const tags = [...new Set(allTagNames(t))];
    const conditions: string[] = [];
    for (const tag of tags) conditions.push(tag);
    if (t.inducement === "Present") conditions.push("Inducement");
    if (t.inducement === "Absent") conditions.push("No Inducement");
    if (t.liquidityTaken === "Yes") conditions.push("Liquidity Taken");
    if (t.choch === "Present") conditions.push("CHoCH");
    if (t.bos === "Present") conditions.push("BOS");
    if (t.displacement === "Present") conditions.push("Displacement");

    for (let i = 0; i < conditions.length; i++) {
      for (let j = i + 1; j < conditions.length; j++) {
        const key = `${conditions[i]} + ${conditions[j]}`;
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key)!.push(t);
      }
    }
  }

  const rows: ComboRow[] = [];
  for (const [combo, list] of buckets) {
    if (list.length < minTrades) continue;
    const stats = computeStats(list);
    if (!stats.totalTrades) continue;
    rows.push({
      combo,
      trades: list.length,
      winRate: stats.winRate,
      avgR: stats.avgR,
      netR: stats.netR,
    });
  }
  return rows.sort((a, b) => b.netR - a.netR);
}

export function computeSessionPerformance(trades: Trade[]): EvalRow[] {
  const sessions = ["Asia", "London", "New York", "London/NY Overlap", "24H", "Other"];
  return sessions
    .map((s) => {
      const subset = trades.filter((t) => t.session === s);
      return subset.length ? evalRow(s, subset) : null;
    })
    .filter((x): x is EvalRow => x !== null)
    .sort((a, b) => b.avgR - a.avgR);
}

export function computeTimeframePerformance(trades: Trade[]): { execution: EvalRow[]; htf: EvalRow[] } {
  const executionMap = new Map<string, Trade[]>();
  const htfMap = new Map<string, Trade[]>();

  for (const t of trades) {
    if (t.executionTimeframe) {
      if (!executionMap.has(t.executionTimeframe)) executionMap.set(t.executionTimeframe, []);
      executionMap.get(t.executionTimeframe)!.push(t);
    }
    if (t.htfTimeframe) {
      if (!htfMap.has(t.htfTimeframe)) htfMap.set(t.htfTimeframe, []);
      htfMap.get(t.htfTimeframe)!.push(t);
    }
  }

  const order = ["1M", "5M", "15M", "1H", "4H", "D1"];
  const sortFn = (a: EvalRow, b: EvalRow) => {
    const ia = order.indexOf(a.label);
    const ib = order.indexOf(b.label);
    if (ia >= 0 && ib >= 0) return ia - ib;
    return a.label.localeCompare(b.label);
  };

  const execution = [...executionMap.entries()].map(([label, list]) => evalRow(label, list)).sort(sortFn);
  const htf = [...htfMap.entries()].map(([label, list]) => evalRow(label, list)).sort(sortFn);
  return { execution, htf };
}

export function computeDirectionPerformance(trades: Trade[]): EvalRow[] {
  return (["BUY", "SELL"] as const)
    .map((d) => {
      const subset = trades.filter((t) => t.direction === d);
      return subset.length ? evalRow(d, subset) : null;
    })
    .filter((x): x is EvalRow => x !== null);
}

export function computeEmotionPerformance(trades: Trade[]): EvalRow[] {
  const map = new Map<string, Trade[]>();
  for (const t of trades) {
    for (const emo of t.emotions) {
      if (!map.has(emo)) map.set(emo, []);
      map.get(emo)!.push(t);
    }
  }
  return [...map.entries()].map(([label, list]) => evalRow(label, list)).sort((a, b) => b.netR - a.netR);
}

export function computeExecutionPerformance(trades: Trade[]): EvalRow[] {
  const levels = ["Perfect", "Good", "Average", "Poor"];
  return levels
    .map((l) => {
      const subset = trades.filter((t) => t.executionQuality === l);
      return subset.length ? evalRow(l, subset) : null;
    })
    .filter((x): x is EvalRow => x !== null);
}

export interface MonthlyRow {
  year: string;
  month: string;
  key: string;
  trades: number;
  winRate: number;
  netR: number;
  netPnl: number;
  profitFactor: number;
  avgR: number;
}

export function computeMonthlyPerformance(trades: Trade[]): MonthlyRow[] {
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const buckets = new Map<string, Trade[]>();
  for (const t of trades) {
    if (!t.date) continue;
    const year = t.date.slice(0, 4);
    const monthIdx = parseInt(t.date.slice(5, 7), 10) - 1;
    if (Number.isNaN(monthIdx)) continue;
    const key = `${year}-${monthNames[monthIdx]}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(t);
  }
  return [...buckets.entries()]
    .map(([key, list]) => {
      const s = computeStats(list);
      const [year, month] = key.split("-");
      return {
        year,
        month,
        key,
        trades: list.length,
        winRate: s.winRate,
        netR: s.netR,
        netPnl: s.netPnl,
        profitFactor: s.profitFactor,
        avgR: s.avgR,
      };
    })
    .sort((a, b) => (a.key < b.key ? -1 : 1));
}

export interface DailySummary {
  date: string;
  trades: number;
  pnl: number;
  r: number;
}

export function computeDailyPerformance(trades: Trade[]): DailySummary[] {
  const map = new Map<string, Trade[]>();
  for (const t of trades) {
    if (!map.has(t.date)) map.set(t.date, []);
    map.get(t.date)!.push(t);
  }
  return [...map.entries()]
    .map(([date, list]) => ({
      date,
      trades: list.length,
      pnl: list.reduce((s, t) => s + t.pnl, 0),
      r: list.reduce((s, t) => s + t.rMultiple, 0),
    }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}

export interface InsightRow {
  grade: string;
  trades: number;
  winRate: number;
  avgR: number;
  netR: number;
}

/** Setup-quality vs outcome: does entry quality predict edge? */
export function computeSetupInsights(trades: Trade[]): InsightRow[] {
  const grades = ["A+", "A", "B", "C", "Invalid"];
  return grades
    .map((g) => {
      const subset = trades.filter((t) => t.entryQuality === g);
      if (!subset.length) return null;
      const s = computeStats(subset);
      return { grade: g, trades: subset.length, winRate: s.winRate, avgR: s.avgR, netR: s.netR };
    })
    .filter((x): x is InsightRow => x !== null);
}

export interface Edge {
  id: string;
  conditions: string[];
  trades: number;
  winRate: number;
  avgR: number;
  netR: number;
}

export function computeEdges(trades: Trade[], minTrades = 8, topN = 12): Edge[] {
  const groups: { conditions: string[]; trades: Trade[] }[] = [];

  const push = (conditions: string[], subset: Trade[]) => {
    if (subset.length >= minTrades) groups.push({ conditions, trades: subset });
  };

  const symbols = [...new Set(trades.map((t) => t.symbol))];
  const sessions = [...new Set(trades.map((t) => t.session))];
  const strategies = [...new Set(trades.map((t) => t.strategyId).filter(Boolean))];
  const qualities = [...new Set(trades.map((t) => t.entryQuality).filter(Boolean))];

  for (const sym of symbols) {
    const symTrades = trades.filter((t) => t.symbol === sym);
    push([sym], symTrades);
    for (const s of sessions) push([sym, s], symTrades.filter((t) => t.session === s));
    for (const s of sessions) push([sym, s, "Inducement"], symTrades.filter((t) => t.session === s && (t.inducement === "Present" || t.liquidityEvents.includes("Inducement"))));
    for (const s of sessions) push([sym, s, "No Inducement"], symTrades.filter((t) => t.session === s && t.inducement !== "Present" && !t.liquidityEvents.includes("Inducement")));
    for (const q of qualities) push([sym, `Quality ${q}`], symTrades.filter((t) => t.entryQuality === q));
    for (const dir of ["BUY", "SELL"] as const) push([sym, dir], symTrades.filter((t) => t.direction === dir));
    for (const strat of strategies) {
      const subset = symTrades.filter((t) => t.strategyId === strat);
      push([sym, `Strategy:${strat}`], subset);
    }
    const tags = new Map<string, Trade[]>();
    for (const t of symTrades) {
      for (const tag of allTagNames(t)) {
        if (!tags.has(tag)) tags.set(tag, []);
        tags.get(tag)!.push(t);
      }
    }
    for (const [tag, subset] of tags) push([sym, tag], subset);
  }

  return groups
    .map((g) => {
      const s = computeStats(g.trades);
      return {
        id: g.conditions.join("|"),
        conditions: g.conditions,
        trades: g.trades.length,
        winRate: s.winRate,
        avgR: s.avgR,
        netR: s.netR,
      };
    })
    .sort((a, b) => b.netR - a.netR || b.trades - a.trades)
    .slice(0, topN);
}

export interface GoodLossBadWin {
  goodLosses: number;
  badWins: number;
  goodWinRate: number;
  goodLossAvgR: number;
  badWinAvgR: number;
}

export function computeProcessQuality(trades: Trade[]): GoodLossBadWin {
  const goodLosses = trades.filter(
    (t) => t.pnl < 0 && (t.wouldTakeAgain === "YES" || t.wouldTakeAgain === "CONDITIONAL")
  );
  const badWins = trades.filter((t) => t.pnl > 0 && t.wouldTakeAgain === "NO");

  const goodWinSubset = trades.filter(
    (t) => t.pnl > 0 && (t.wouldTakeAgain === "YES" || t.wouldTakeAgain === "CONDITIONAL")
  );
  const goodWinRate = goodWinSubset.length + goodLosses.length > 0
    ? (goodWinSubset.length / (goodWinSubset.length + goodLosses.length)) * 100
    : 0;

  return {
    goodLosses: goodLosses.length,
    badWins: badWins.length,
    goodWinRate,
    goodLossAvgR: goodLosses.length ? goodLosses.reduce((s, t) => s + t.rMultiple, 0) / goodLosses.length : 0,
    badWinAvgR: badWins.length ? badWins.reduce((s, t) => s + t.rMultiple, 0) / badWins.length : 0,
  };
}

export function sampleWarning(trades: number, threshold = 20): string | null {
  if (trades === 0) return null;
  if (trades < threshold) return `Small sample — only ${trades} trade${trades === 1 ? "" : "s"}`;
  return null;
}

export function rowR(r: number): string {
  return formatR(r);
}