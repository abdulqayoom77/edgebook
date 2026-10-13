import { useJournalStore } from "@/lib/store";
import { useResearchStore } from "@/lib/store/research";
import { SEED_STRATEGY_1 } from "@/lib/seed";
import type { BacktestSession } from "@/types/backtest";
import type { NewTrade } from "@/types/trade";

export function reset(): void {
  useJournalStore.getState().resetToSeed();
  useResearchStore.setState({ savedFilters: [], snapshots: [] });
}

export type BacktestInput = Omit<BacktestSession, "id" | "createdAt" | "updatedAt">;

export function makeBacktestInput(overrides: Partial<BacktestInput> = {}): BacktestInput {
  return {
    name: "Test Session",
    symbol: "XAUUSD",
    instrumentId: "inst-xauusd",
    assetClass: "METALS",
    instrument: "XAUUSD",
    month: "March 2026",
    startDate: "2026-03-01",
    endDate: "2026-03-31",
    startingBalance: 10000,
    riskModel: "FIXED",
    riskPerTrade: 25,
    riskPercent: 0,
    strategyId: null,
    timezone: "UTC",
    accountId: null,
    pipSize: 0.1,
    pointSize: 0.01,
    ...overrides,
  };
}

export function makeStrategyInput(overrides: Partial<Omit<typeof SEED_STRATEGY_1, "id" | "createdAt" | "updatedAt">> = {}) {
  const { id, createdAt, updatedAt, ...rest } = SEED_STRATEGY_1;
  void id;
  void createdAt;
  void updatedAt;
  return { ...rest, ...overrides };
}

export function makeTradeInput(overrides: Partial<NewTrade> = {}): NewTrade {
  return {
    backtestId: "backtest-sep-2025",
    accountId: "acc-funded",
    symbol: "XAUUSD",
    instrumentId: "inst-xauusd",
    assetClass: "METALS",
    date: "2026-03-10",
    time: "09:15",
    timezone: "UTC",
    direction: "BUY",
    entry: 2900,
    stopLoss: 2895,
    takeProfit: 2915,
    exitPrice: 2915,
    exitTime: "11:00",
    riskAmount: 25,
    positionSize: 0.5,
    movementUnit: "price",
    status: "TP",
    partialExits: [],
    htfBias: "Bullish",
    ltfBias: "Bullish",
    tradingBias: "Buy Side",
    htfTimeframe: "1H",
    ltfTimeframe: "15M",
    executionTimeframe: "5M",
    session: "London",
    strategyId: null,
    orderBlocks: [],
    confirmations: [],
    liquidityEvents: [],
    setupTags: [],
    customTags: [],
    inducement: null,
    liquidityTaken: null,
    choch: null,
    bos: null,
    displacement: null,
    structureLocation: null,
    marketStructureLeg: null,
    obQuality: null,
    htfAlignment: "Aligned",
    entryQuality: "A",
    executionQuality: "Good",
    emotions: [],
    reasons: [],
    failureReasons: [],
    whatShouldHaveDone: "",
    category: "REAL",
    notes: "",
    wouldTakeAgain: null,
    screenshots: [],
    setupScore: null,
    setupGrade: null,
    ...overrides,
  } as NewTrade;
}