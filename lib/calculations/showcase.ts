import { Trade } from "@/types/trade";

function sortTrades(trades: Trade[]): Trade[] {
  return [...trades].sort(
    (a, b) => new Date(a.date + "T" + (a.time || "00:00")).getTime() - new Date(b.date + "T" + (b.time || "00:00")).getTime(),
  );
}

export interface DrawdownPoint {
  index: number;
  date: string;
  /** Percent below the running equity peak (<= 0). */
  drawdown: number;
}

export function computeDrawdownSeries(trades: Trade[], startingBalance: number): DrawdownPoint[] {
  let balance = startingBalance;
  let peak = startingBalance;
  const out: DrawdownPoint[] = [{ index: 0, date: "Start", drawdown: 0 }];
  sortTrades(trades).forEach((t, i) => {
    balance += t.pnl;
    peak = Math.max(peak, balance);
    out.push({ index: i + 1, date: t.date, drawdown: peak > 0 ? ((balance - peak) / peak) * 100 : 0 });
  });
  return out;
}

export interface DayPnl {
  date: string; // YYYY-MM-DD
  pnl: number;
  trades: number;
}

export function computeDailyPnl(trades: Trade[]): DayPnl[] {
  const map = new Map<string, DayPnl>();
  for (const t of trades) {
    const d = map.get(t.date) ?? { date: t.date, pnl: 0, trades: 0 };
    d.pnl += t.pnl;
    d.trades += 1;
    map.set(t.date, d);
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export interface MonthPnl {
  month: string; // YYYY-MM
  pnl: number;
  trades: number;
}

export function computeMonthlyPnl(trades: Trade[]): MonthPnl[] {
  const map = new Map<string, MonthPnl>();
  for (const t of trades) {
    const key = t.date.slice(0, 7);
    const m = map.get(key) ?? { month: key, pnl: 0, trades: 0 };
    m.pnl += t.pnl;
    m.trades += 1;
    map.set(key, m);
  }
  return [...map.values()].sort((a, b) => a.month.localeCompare(b.month));
}

export interface RBucket {
  label: string;
  count: number;
  negative: boolean;
}

/** Histogram of R multiples in 0.5R buckets, clamped to [-1, 3+]. */
export function computeRDistribution(trades: Trade[]): RBucket[] {
  const edges = [-1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3];
  const buckets: RBucket[] = edges.map((e, i) => ({
    label: i === edges.length - 1 ? `${e}R+` : `${e}R`,
    count: 0,
    negative: e < 0,
  }));
  for (const t of trades) {
    const r = Math.min(Math.max(t.rMultiple, -1), 3);
    let idx = edges.findIndex((e, i) => r >= e && (i === edges.length - 1 || r < edges[i + 1]));
    if (idx < 0) idx = 0;
    buckets[idx].count += 1;
  }
  return buckets;
}
