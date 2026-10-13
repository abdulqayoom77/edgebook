import { Trade } from "@/types/trade";

export interface TradeStats {
  totalTrades: number;
  wins: number;
  losses: number;
  breakevens: number;
  winRate: number; // 0-100
  lossRate: number;
  netPnl: number;
  netR: number;
  avgWin: number;
  avgLoss: number;
  avgR: number;
  bestTrade: number;
  worstTrade: number;
  profitFactor: number;
  expectancy: number;
}

export function computeStats(trades: Trade[]): TradeStats {
  const totalTrades = trades.length;
  const wins = trades.filter((t) => t.pnl > 0);
  const losses = trades.filter((t) => t.pnl < 0);
  const breakevens = trades.filter((t) => t.pnl === 0);

  const netPnl = trades.reduce((sum, t) => sum + t.pnl, 0);
  const netR = trades.reduce((sum, t) => sum + t.rMultiple, 0);

  const grossWin = wins.reduce((sum, t) => sum + t.pnl, 0);
  const grossLoss = Math.abs(losses.reduce((sum, t) => sum + t.pnl, 0));

  const avgWin = wins.length ? grossWin / wins.length : 0;
  const avgLoss = losses.length ? grossLoss / losses.length : 0;
  const avgR = totalTrades ? netR / totalTrades : 0;

  const bestTrade = trades.length ? Math.max(...trades.map((t) => t.pnl)) : 0;
  const worstTrade = trades.length ? Math.min(...trades.map((t) => t.pnl)) : 0;

  const winRate = totalTrades ? (wins.length / totalTrades) * 100 : 0;
  const lossRate = totalTrades ? (losses.length / totalTrades) * 100 : 0;

  const profitFactor = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? Infinity : 0;

  const winProb = totalTrades ? wins.length / totalTrades : 0;
  const lossProb = totalTrades ? losses.length / totalTrades : 0;
  const expectancy = winProb * avgWin - lossProb * avgLoss;

  return {
    totalTrades,
    wins: wins.length,
    losses: losses.length,
    breakevens: breakevens.length,
    winRate,
    lossRate,
    netPnl,
    netR,
    avgWin,
    avgLoss,
    avgR,
    bestTrade,
    worstTrade,
    profitFactor,
    expectancy,
  };
}

export interface SetupPerformanceRow {
  setup: string;
  trades: number;
  winRate: number;
  avgR: number;
  netR: number;
}

export function computeSetupPerformance(trades: Trade[]): SetupPerformanceRow[] {
  const buckets = new Map<string, Trade[]>();

  for (const t of trades) {
    const tags = [...t.orderBlocks, ...t.confirmations, ...t.liquidityEvents];
    for (const tag of tags) {
      if (!buckets.has(tag)) buckets.set(tag, []);
      buckets.get(tag)!.push(t);
    }
    // Also bucket "No <tag>" absence markers for key liquidity concepts
    if (!t.liquidityEvents.includes("Inducement")) {
      const key = "No Inducement";
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key)!.push(t);
    }
  }

  const rows: SetupPerformanceRow[] = [];
  for (const [setup, list] of buckets) {
    const stats = computeStats(list);
    rows.push({
      setup,
      trades: list.length,
      winRate: stats.winRate,
      avgR: stats.avgR,
      netR: stats.netR,
    });
  }

  return rows.sort((a, b) => b.netR - a.netR);
}

export interface FailureReasonRow {
  reason: string;
  count: number;
}

export function computeFailureReasons(trades: Trade[]): FailureReasonRow[] {
  const counts = new Map<string, number>();
  for (const t of trades) {
    if (t.pnl >= 0) continue;
    for (const reason of t.failureReasons) {
      counts.set(reason, (counts.get(reason) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count);
}

export interface ConditionalRow {
  label: string;
  trades: number;
  winRate: number;
  avgR: number;
}

export function computeConditional(
  trades: Trade[],
  predicate: (t: Trade) => boolean,
  label: string
): ConditionalRow {
  const subset = trades.filter(predicate);
  const stats = computeStats(subset);
  return { label, trades: subset.length, winRate: stats.winRate, avgR: stats.avgR };
}

export interface QualityResultRow {
  label: "Good Win" | "Bad Win" | "Good Loss" | "Bad Loss";
  count: number;
}

/** "Good trade" = would take again YES or CONDITIONAL; "Bad trade" = NO. */
export function computeQualityMatrix(trades: Trade[]): QualityResultRow[] {
  let goodWin = 0,
    badWin = 0,
    goodLoss = 0,
    badLoss = 0;

  for (const t of trades) {
    const isWin = t.pnl > 0;
    const isGood = t.wouldTakeAgain === "YES" || t.wouldTakeAgain === "CONDITIONAL";
    const isBad = t.wouldTakeAgain === "NO";
    if (isWin && isGood) goodWin++;
    else if (isWin && isBad) badWin++;
    else if (!isWin && isGood) goodLoss++;
    else if (!isWin && isBad) badLoss++;
  }

  return [
    { label: "Good Win", count: goodWin },
    { label: "Bad Win", count: badWin },
    { label: "Good Loss", count: goodLoss },
    { label: "Bad Loss", count: badLoss },
  ];
}

export interface EquityPoint {
  index: number;
  date: string;
  balance: number;
  r?: number;
}

export function computeEquityCurve(trades: Trade[], startingBalance: number): EquityPoint[] {
  const sorted = [...trades].sort(
    (a, b) => new Date(a.date + "T" + (a.time || "00:00")).getTime() -
      new Date(b.date + "T" + (b.time || "00:00")).getTime()
  );
  let balance = startingBalance;
  let totalR = 0;
  const points: EquityPoint[] = [{ index: 0, date: "Start", balance, r: 0 }];
  sorted.forEach((t, i) => {
    balance += t.pnl;
    totalR += t.rMultiple;
    points.push({ index: i + 1, date: t.date, balance, r: totalR });
  });
  return points;
}
