/* eslint-disable @typescript-eslint/no-explicit-any */
import { Trade, TradeResult } from "@/types/trade";
import { BacktestSession } from "@/types/backtest";
import { StrategyTemplate } from "@/types/strategy";
import { AppSettings } from "@/types/app";
import { Instrument } from "@/types/instrument";
import { Account } from "@/types/account";
import { DailyJournalEntry } from "@/types/journal";
import { CustomTag } from "@/types/tag";
import {
  buildCatalogInstruments,
  defaultInstrumentForSymbol,
} from "./catalog/instruments";
import { priceDistance } from "./calculations/pips";

export const STATE_VERSION = 2;

export interface V1State {
  trades: any[];
  backtests: any[];
  strategies: any[];
  settings: any;
}

export interface V2State {
  version: number;
  trades: Trade[];
  backtests: BacktestSession[];
  strategies: StrategyTemplate[];
  instruments: Instrument[];
  accounts: Account[];
  journalEntries: DailyJournalEntry[];
  customTags: CustomTag[];
  favoriteInstruments: string[];
  recentInstruments: string[];
  settings: AppSettings;
}

function migrateResultToStatus(
  result: TradeResult | undefined,
): Trade["status"] {
  switch (result) {
    case "TP":
      return "TP";
    case "SL":
      return "SL";
    case "BE":
      return "BE";
    default:
      return "Manual Exit";
  }
}

function derivePriceDistance(t: any): number {
  if (typeof t.rMultiple === "number" && t.rMultiple !== 0) {
    const slD = priceDistance(t.entry, t.stopLoss);
    return Math.min(
      Math.abs(t.rMultiple) * slD,
      priceDistance(t.entry, t.takeProfit ?? t.entry) * 1.2,
    );
  }
  return 0;
}

export function migrateV1ToV2(v1: V1State): V2State {
  const instruments = buildCatalogInstruments();
  const bySymbol = new Map(instruments.map((i) => [i.symbol, i]));

  const symbolsReferenced = new Set<string>();
  for (const t of v1.trades ?? [])
    if (t.instrument) symbolsReferenced.add(t.instrument);
  for (const b of v1.backtests ?? [])
    if (b.instrument) symbolsReferenced.add(b.instrument);
  for (const s of v1.strategies ?? [])
    if (s.instrument) symbolsReferenced.add(s.instrument);

  for (const sym of symbolsReferenced) {
    if (!bySymbol.has(sym)) {
      const inst = defaultInstrumentForSymbol(sym);
      bySymbol.set(inst.symbol, inst);
      instruments.push(inst);
    }
  }

  const backtestById = new Map();
  const backtests: BacktestSession[] = (v1.backtests ?? []).map((b: any) => {
    const symbol = (b.instrument || "XAUUSD") as string;
    const instrument = bySymbol.get(symbol);
    const bt: BacktestSession = {
      id: b.id,
      name: b.name ?? `${symbol} — ${b.month ?? ""}`,
      symbol,
      instrumentId: instrument?.id ?? null,
      assetClass: instrument?.assetClass ?? "OTHER",
      instrument: symbol,
      month: b.month ?? "",
      startDate: b.startDate ?? "",
      endDate: b.endDate ?? "",
      startingBalance: b.startingBalance ?? 10000,
      riskModel: "FIXED",
      riskPerTrade: b.riskPerTrade ?? 25,
      riskPercent: 0,
      strategyId: b.strategyId ?? null,
      timezone: instrument?.defaultSessionTimezone ?? "UTC",
      accountId: null,
      pipSize: b.pipSize ?? 0.1,
      pointSize: b.pointSize ?? 0.01,
      createdAt: b.createdAt ?? new Date().toISOString(),
      updatedAt: b.updatedAt ?? new Date().toISOString(),
    };
    backtestById.set(bt.id, bt);
    return bt;
  });

  const trades: Trade[] = (v1.trades ?? []).map((t: any, idx: number) => {
    const symbol = (t.instrument || "XAUUSD") as string;
    const instrument = bySymbol.get(symbol);
    const result: TradeResult = t.result ?? "Manual";
    const isReal = t.isRealTrade ?? true;
    const startingBalance =
      backtestById.get(t.backtestId)?.startingBalance ?? 10000;
    const realizedRR = typeof t.rMultiple === "number" ? t.rMultiple : 0;

    const mapped: Trade = {
      id: t.id,
      backtestId: t.backtestId,
      accountId: null,
      tradeNumber: t.tradeNumber ?? idx + 1,
      symbol,
      instrumentId: instrument?.id ?? null,
      assetClass: instrument?.assetClass ?? "OTHER",
      date: t.date,
      time: t.time ?? "00:00",
      timezone: instrument?.defaultSessionTimezone ?? "UTC",
      direction: t.direction ?? "BUY",
      entry: t.entry ?? 0,
      stopLoss: t.stopLoss ?? 0,
      takeProfit: t.takeProfit ?? 0,
      exitPrice: null,
      exitTime: null,
      riskAmount: t.riskAmount ?? 25,
      positionSize: null,
      plannedRR:
        priceDistance(t.entry, t.takeProfit ?? 0) /
        (priceDistance(t.entry, t.stopLoss) || 1),
      realizedRR,
      maxRR: typeof t.maxRR === "number" ? t.maxRR : null,
      maxFavorablePrice:
        typeof t.maxFavorablePrice === "number" ? t.maxFavorablePrice : null,
      maxRRRecordedAt:
        typeof t.maxRRRecordedAt === "string" ? t.maxRRRecordedAt : null,
      priceDistance: derivePriceDistance(t),
      movementUnit: instrument?.movementUnit ?? "pips",
      pnl: t.pnl ?? 0,
      pnlPercentage: ((t.pnl ?? 0) / startingBalance) * 100,
      rMultiple: realizedRR,
      status: migrateResultToStatus(result),
      result,
      partialExits: [],
      htfBias: t.htfBias ?? "Neutral",
      ltfBias: t.ltfBias ?? "Neutral",
      tradingBias: t.tradingBias ?? "No Trade",
      htfTimeframe: "1H",
      ltfTimeframe: "15M",
      executionTimeframe: null,
      session: t.session ?? "Other",
      strategyId: t.strategyId ?? null,
      orderBlocks: t.orderBlocks ?? [],
      confirmations: t.confirmations ?? [],
      liquidityEvents: t.liquidityEvents ?? [],
      setupTags: [],
      customTags: [],
      inducement: t.inducement ?? null,
      liquidityTaken: t.liquidityTaken ?? null,
      choch: t.choch ?? null,
      bos: null,
      displacement: null,
      structureLocation: t.structureLocation ?? null,
      marketStructureLeg: t.marketStructureLeg ?? null,
      obQuality: t.obQuality ?? null,
      htfAlignment: t.htfAlignment ?? null,
      entryQuality: t.entryQuality ?? "B",
      executionQuality: null,
      emotions: [],
      reasons: t.reasons ?? [],
      failureReasons: t.failureReasons ?? [],
      whatShouldHaveDone: t.whatShouldHaveDone ?? "",
      category: isReal ? "REAL" : "CHART_MARKUP",
      isRealTrade: isReal,
      isBacktestOnly: !isReal,
      notes: t.notes ?? "",
      wouldTakeAgain: t.wouldTakeAgain ?? null,
      screenshots: t.screenshots ?? [],
      setupScore: t.setupScore ?? null,
      setupGrade: t.setupGrade ?? null,
      createdAt: t.createdAt ?? new Date().toISOString(),
      updatedAt: t.updatedAt ?? new Date().toISOString(),
    };
    mapped.pnl = t.pnl ?? 0;
    return mapped;
  });

  const strategies: StrategyTemplate[] = (v1.strategies ?? []).map(
    (s: any) => ({
      id: s.id,
      name: s.name ?? "Strategy",
      instrument: s.instrument ?? null,
      allowedSymbols: s.instrument ? [s.instrument] : [],
      htfBias: s.htfBias ?? null,
      ltfBias: s.ltfBias ?? null,
      tradingBias: s.tradingBias ?? null,
      defaultOrderBlocks: s.defaultOrderBlocks ?? [],
      defaultConfirmations: s.defaultConfirmations ?? [],
      defaultLiquidityEvents: s.defaultLiquidityEvents ?? [],
      defaultSetupTags: [],
      riskModel: "FIXED",
      riskAmount: s.riskAmount ?? 25,
      riskPercent: 0,
      defaultRR: s.defaultRR ?? 3,
      scoreRules: s.scoreRules ?? [],
      createdAt: s.createdAt ?? new Date().toISOString(),
      updatedAt: s.updatedAt ?? new Date().toISOString(),
    }),
  );

  const s = v1.settings ?? {};
  const settings: AppSettings = {
    accountSize: s.accountSize ?? 10000,
    riskPerTrade: s.riskPerTrade ?? 25,
    riskModel: "FIXED",
    riskPercent: 0,
    pipSize: s.pipSize ?? 0.1,
    pointSize: s.pointSize ?? 0.01,
    activeBacktestId: s.activeBacktestId ?? null,
    defaultAccountId: null,
  };

  return {
    version: STATE_VERSION,
    trades,
    backtests,
    strategies,
    instruments,
    accounts: [],
    journalEntries: [],
    customTags: [],
    favoriteInstruments: instruments
      .filter((i) => i.favorite)
      .map((i) => i.symbol),
    recentInstruments: [],
    settings,
  };
}
