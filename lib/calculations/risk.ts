import { Trade } from "@/types/trade";
import { computeStats } from "./stats";

function sortByDate(trades: Trade[]): Trade[] {
  return [...trades].sort(
    (a, b) =>
      new Date(a.date + "T" + (a.time || "00:00")).getTime() -
      new Date(b.date + "T" + (b.time || "00:00")).getTime()
  );
}

export interface DrawdownPoint {
  index: number;
  date: string;
  balance: number;
  peak: number;
  drawdown: number; // amount below peak, negative
  drawdownPct: number; // negative
}

export interface DrawdownAnalytics {
  maxDrawdown: number; // amount, negative
  maxDrawdownPct: number; // negative
  averageDrawdown: number; // amount, negative
  currentDrawdown: number; // amount, negative
  currentDrawdownPct: number; // negative
  longestLosingStreak: number;
  longestWinningStreak: number;
  currentStreak: number; // positive = wins, negative = losses
  curve: DrawdownPoint[];
}

export function computeDrawdowns(trades: Trade[], startingBalance: number): DrawdownAnalytics {
  const sorted = sortByDate(trades);
  let balance = startingBalance;
  let peak = startingBalance;
  let maxDrawdown = 0;
  let maxDrawdownPct = 0;
  const drawdowns: number[] = [];
  const curve: DrawdownPoint[] = [{ index: 0, date: "Start", balance, peak, drawdown: 0, drawdownPct: 0 }];

  let longestLosingStreak = 0;
  let longestWinningStreak = 0;
  let losingRun = 0;
  let winningRun = 0;

  for (const t of sorted) {
    balance += t.pnl;
    if (balance > peak) peak = balance;
    const dd = balance - peak;
    const ddPct = peak > 0 ? (dd / peak) * 100 : 0;
    if (dd < maxDrawdown) maxDrawdown = dd;
    if (ddPct < maxDrawdownPct) maxDrawdownPct = ddPct;
    if (dd < 0) drawdowns.push(Math.abs(dd));
    curve.push({ index: curve.length, date: t.date, balance, peak, drawdown: dd, drawdownPct: ddPct });

    if (t.pnl > 0) {
      winningRun += 1;
      losingRun = 0;
    } else if (t.pnl < 0) {
      losingRun += 1;
      winningRun = 0;
    }
    if (winningRun > longestWinningStreak) longestWinningStreak = winningRun;
    if (losingRun > longestLosingStreak) longestLosingStreak = losingRun;
  }

  const averageDrawdown = drawdowns.length ? -drawdowns.reduce((a, b) => a + b, 0) / drawdowns.length : 0;
  const endBalance = balance;
  const currentDrawdown = endBalance - peak;
  const currentDrawdownPct = peak > 0 ? (currentDrawdown / peak) * 100 : 0;

  // Current streak: walk backwards from the end.
  let currentStreak = 0;
  if (sorted.length > 0) {
    for (let i = sorted.length - 1; i >= 0; i--) {
      const pnl = sorted[i].pnl;
      if (pnl === 0) break;
      const dir = pnl > 0 ? 1 : -1;
      if (currentStreak === 0) currentStreak = dir;
      else if (dir !== Math.sign(currentStreak)) break;
      currentStreak += dir;
    }
  }

  return {
    maxDrawdown,
    maxDrawdownPct,
    averageDrawdown,
    currentDrawdown,
    currentDrawdownPct,
    longestLosingStreak,
    longestWinningStreak,
    currentStreak,
    curve,
  };
}

export interface AccountPerformance {
  startingBalance: number;
  endingBalance: number;
  netPnl: number;
  netR: number;
  winRate: number;
  profitFactor: number;
  totalTrades: number;
  maxDrawdown: number;
  maxDrawdownPct: number;
  currentDrawdown: number;
  currentDrawdownPct: number;
  bestDay: number;
  worstDay: number;
}

export function computeAccountPerformance(trades: Trade[], startingBalance: number): AccountPerformance {
  const stats = computeStats(trades);
  const dd = computeDrawdowns(trades, startingBalance);
  const endingBalance = trades.reduce((sum, t) => sum + t.pnl, 0) + startingBalance;

  const daily = new Map<string, number>();
  for (const t of trades) {
    daily.set(t.date, (daily.get(t.date) ?? 0) + t.pnl);
  }
  const dayValues = [...daily.values()];

  return {
    startingBalance,
    endingBalance,
    netPnl: stats.netPnl,
    netR: stats.netR,
    winRate: stats.winRate,
    profitFactor: stats.profitFactor,
    totalTrades: stats.totalTrades,
    maxDrawdown: dd.maxDrawdown,
    maxDrawdownPct: dd.maxDrawdownPct,
    currentDrawdown: dd.currentDrawdown,
    currentDrawdownPct: dd.currentDrawdownPct,
    bestDay: dayValues.length ? Math.max(...dayValues) : 0,
    worstDay: dayValues.length ? Math.min(...dayValues) : 0,
  };
}