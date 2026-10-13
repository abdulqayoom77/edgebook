import { Trade } from "@/types/trade";
import { BacktestSession } from "@/types/backtest";
import { DailyJournalEntry } from "@/types/journal";
import type { PersistedJournalData } from "@/lib/store";
import {
  SEED_ACCOUNT,
  SEED_ACCOUNT_CRYPTO,
  SEED_BACKTEST,
  SEED_BACKTEST_BTC,
  SEED_BACKTEST_EUR,
  SEED_BACKTEST_NAS,
  SEED_CUSTOM_TAGS,
  SEED_FAVORITES,
  SEED_INSTRUMENTS,
  SEED_SETTINGS,
  SEED_STRATEGY_1,
  SEED_STRATEGY_2,
} from "@/lib/seed";

/** True on the public portfolio deployment: demo data, no server sync. */
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

/** Deterministic PRNG so the demo looks identical on every load. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Market {
  backtest: BacktestSession;
  base: number;
  /** Typical stop distance in price units. */
  stop: number;
  decimals: number;
  trades: number;
  winRate: number;
  sessions: Trade["session"][];
}

const RANGE = { startDate: "2025-01-02", endDate: "2025-09-30", month: "Jan – Sep 2025" };
const RISK = 50;

const MARKETS: Market[] = [
  { backtest: SEED_BACKTEST, base: 3150, stop: 7, decimals: 1, trades: 110, winRate: 0.5, sessions: ["London", "New York", "London/NY Overlap"] },
  { backtest: SEED_BACKTEST_NAS, base: 21000, stop: 55, decimals: 1, trades: 62, winRate: 0.47, sessions: ["New York", "London/NY Overlap"] },
  { backtest: SEED_BACKTEST_EUR, base: 1.08, stop: 0.0014, decimals: 5, trades: 48, winRate: 0.45, sessions: ["London", "London/NY Overlap"] },
  { backtest: SEED_BACKTEST_BTC, base: 92000, stop: 650, decimals: 1, trades: 40, winRate: 0.48, sessions: ["Asia", "New York"] },
];

const SETUPS: { tags: string[]; ob: Trade["orderBlocks"]; conf: Trade["confirmations"]; liq: Trade["liquidityEvents"]; edge: number }[] = [
  { tags: ["OB", "CHoCH"], ob: ["15M OB", "5M OB"], conf: ["5M Close Above OB"], liq: ["Inducement", "Liquidity Sweep"], edge: 0.1 },
  { tags: ["FVG", "Displacement"], ob: ["5M OB"], conf: ["Displacement"], liq: ["Stop Hunt"], edge: 0.05 },
  { tags: ["Breaker", "BOS"], ob: ["15M OB"], conf: ["BOS", "Retest"], liq: ["Equal Lows"], edge: 0 },
  { tags: ["OTE", "Discount"], ob: ["1H OB"], conf: ["CHoCH"], liq: ["Previous Low"], edge: 0.04 },
  { tags: ["Judas Swing", "Power of 3"], ob: ["15M OB"], conf: ["1M Close Above OB"], liq: ["Session High"], edge: -0.06 },
];

const FAILURES: Trade["failureReasons"][number][] = [
  "No inducement",
  "Entered too early",
  "Counter-trend",
  "Weak displacement",
  "News",
  "Entry too aggressive",
];

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function addDays(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function weekdayDates(count: number, rng: () => number): string[] {
  const span = 270;
  const dates: string[] = [];
  for (let i = 0; i < count; i++) {
    let iso = addDays(RANGE.startDate, Math.floor((i / count) * span + rng() * (span / count)));
    const day = new Date(iso + "T00:00:00Z").getUTCDay();
    if (day === 6) iso = addDays(iso, 2);
    if (day === 0) iso = addDays(iso, 1);
    dates.push(iso);
  }
  return dates.sort();
}

function round(n: number, d: number): number {
  const f = 10 ** d;
  return Math.round(n * f) / f;
}

function buildTrades(): Trade[] {
  const rng = mulberry32(20250101);
  const stamp = "2025-10-01T00:00:00.000Z";
  const out: Trade[] = [];
  let id = 0;

  for (const m of MARKETS) {
    const dates = weekdayDates(m.trades, rng);
    let tradeNumber = 0;
    let streak = 0; // >0 hot streak, <0 cold streak
    dates.forEach((date, i) => {
      const setup = pick(rng, SETUPS);
      // Mild streakiness: momentum on the previous outcome.
      const p = Math.min(0.8, Math.max(0.25, m.winRate + setup.edge + streak * 0.025));
      const roll = rng();
      const isBE = roll > 0.93;
      const win = !isBE && rng() < p;
      const status: Trade["status"] = isBE ? "BE" : win ? "TP" : "SL";
      streak = win ? Math.min(streak + 1, 3) : isBE ? streak : Math.max(streak - 1, -3);

      const direction: Trade["direction"] = rng() > 0.46 ? "BUY" : "SELL";
      const sign = direction === "BUY" ? 1 : -1;
      const drift = (i / m.trades) * m.base * 0.06;
      const entry = round(m.base + drift + (rng() - 0.5) * m.base * 0.02, m.decimals);
      const stopDist = m.stop * (0.7 + rng() * 0.7);
      const plannedRR = round(1.2 + rng() * 1.4, 1);
      const stopLoss = round(entry - sign * stopDist, m.decimals);
      const takeProfit = round(entry + sign * stopDist * plannedRR, m.decimals);
      const realizedRR = status === "TP" ? plannedRR : status === "SL" ? -1 : 0;
      const exitPrice = status === "TP" ? takeProfit : status === "SL" ? stopLoss : entry;
      const pnl = round(realizedRR * RISK, 2);
      const session = pick(rng, m.sessions);
      const hour = session === "Asia" ? 3 : session === "London" ? 8 : session === "New York" ? 14 : 12;
      const time = `${String(hour + Math.floor(rng() * 2)).padStart(2, "0")}:${String(Math.floor(rng() * 12) * 5).padStart(2, "0")}`;
      const quality: Trade["entryQuality"] = win ? pick(rng, ["A+", "A", "A", "B"] as const) : pick(rng, ["B", "C", "B", "A"] as const);
      const emotions: Trade["emotions"] = win ? ["Calm"] : rng() > 0.6 ? [pick(rng, ["FOMO", "Impatient", "Hesitant"] as const)] : [];
      tradeNumber += 1;
      id += 1;

      out.push({
        id: `demo-${id}`,
        backtestId: m.backtest.id,
        accountId: m.backtest.accountId,
        tradeNumber,
        symbol: m.backtest.symbol,
        instrumentId: m.backtest.instrumentId,
        assetClass: m.backtest.assetClass,
        date,
        time,
        timezone: "UTC",
        direction,
        entry,
        stopLoss,
        takeProfit,
        exitPrice,
        exitTime: null,
        riskAmount: RISK,
        positionSize: null,
        plannedRR,
        realizedRR,
        priceDistance: round(Math.abs(realizedRR) * stopDist, m.decimals),
        movementUnit: m.backtest.assetClass === "FOREX" ? "pips" : "points",
        pnl,
        pnlPercentage: round((pnl / 10000) * 100, 2),
        rMultiple: realizedRR,
        status,
        result: status === "TP" ? "TP" : status === "SL" ? "SL" : "BE",
        partialExits: [],
        htfBias: direction === "BUY" ? "Bullish" : "Bearish",
        ltfBias: direction === "BUY" ? "Bullish" : "Bearish",
        tradingBias: direction === "BUY" ? "Buy Side" : "Sell Side",
        htfTimeframe: "1H",
        ltfTimeframe: "15M",
        executionTimeframe: "5M",
        session,
        strategyId: m.backtest.strategyId,
        orderBlocks: setup.ob,
        confirmations: setup.conf,
        liquidityEvents: setup.liq,
        setupTags: setup.tags,
        customTags: win && quality === "A+" ? ["A+ Setup"] : [],
        inducement: win ? "Present" : rng() > 0.5 ? "Absent" : "Present",
        liquidityTaken: win ? "Yes" : "No",
        choch: "Present",
        bos: "Present",
        displacement: win ? "Present" : "Unsure",
        structureLocation: direction === "BUY" ? "Discount" : "Premium",
        marketStructureLeg: "Existing leg",
        obQuality: "Fresh",
        htfAlignment: win || rng() > 0.4 ? "Aligned" : "Counter-trend",
        entryQuality: quality,
        executionQuality: win ? pick(rng, ["Perfect", "Good", "Good"] as const) : pick(rng, ["Average", "Poor", "Good"] as const),
        emotions,
        reasons: [...setup.ob, ...setup.conf],
        failureReasons: status === "SL" ? [pick(rng, FAILURES)] : [],
        whatShouldHaveDone: status === "SL" ? "Wait for inducement and a full confirmation close before entering." : "",
        category: i % 7 === 0 ? "PAPER" : "BACKTEST",
        isRealTrade: false,
        isBacktestOnly: true,
        notes: "",
        wouldTakeAgain: win ? "YES" : "CONDITIONAL",
        screenshots: [],
        setupScore: null,
        setupGrade: null,
        createdAt: stamp,
        updatedAt: stamp,
      });
    });
  }
  return out;
}

const JOURNAL: DailyJournalEntry[] = [
  {
    id: "demo-journal-1",
    date: "2025-03-12",
    marketConditions: "CPI print drove a sharp sweep of Asian lows before reversing into London.",
    bias: "Bullish above the daily open, buy dips into the 15M OB",
    saw: "Clean sweep, displacement back through structure, OB left behind.",
    didWell: "Waited for the 5M close above the OB; did not chase the first leg.",
    didPoorly: "Moved my stop to breakeven too early and got tagged before the real move.",
    emotionalState: "Calm, patient.",
    followedRules: "Yes",
    lessons: "Trust the plan. Let the trade breathe until 1R before touching the stop.",
    createdAt: "2025-03-12T20:00:00.000Z",
    updatedAt: "2025-03-12T20:00:00.000Z",
  },
  {
    id: "demo-journal-2",
    date: "2025-06-24",
    marketConditions: "Low-volume Tuesday, tight range into the New York open.",
    bias: "Neutral — no clear HTF direction",
    saw: "Two choppy fakeouts with no displacement.",
    didWell: "Sat out the first hour of New York.",
    didPoorly: "Took a counter-trend revenge trade after the first loss.",
    emotionalState: "Impatient after the early stop-out.",
    followedRules: "No",
    lessons: "No inducement, no trade. Two losses in a day means I'm done.",
    createdAt: "2025-06-24T20:00:00.000Z",
    updatedAt: "2025-06-24T20:00:00.000Z",
  },
];

export function buildDemoState(): PersistedJournalData {
  const backtests = MARKETS.map((m) => ({
    ...m.backtest,
    ...RANGE,
    name: `${m.backtest.symbol} — ${RANGE.month}`,
    riskPerTrade: RISK,
  }));
  return {
    trades: buildTrades(),
    backtests,
    strategies: [SEED_STRATEGY_1, SEED_STRATEGY_2],
    instruments: SEED_INSTRUMENTS,
    accounts: [SEED_ACCOUNT, SEED_ACCOUNT_CRYPTO],
    journalEntries: JOURNAL,
    customTags: SEED_CUSTOM_TAGS,
    favoriteInstruments: SEED_FAVORITES,
    recentInstruments: [],
    settings: { ...SEED_SETTINGS, riskPerTrade: RISK, activeBacktestId: backtests[0].id },
  };
}
