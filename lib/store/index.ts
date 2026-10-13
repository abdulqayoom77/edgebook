"use client";

import { create } from "zustand";
import { nanoid } from "nanoid";
import { Trade, NewTrade, TRADE_CATEGORIES } from "@/types/trade";
import { BacktestSession } from "@/types/backtest";
import { StrategyTemplate } from "@/types/strategy";
import { AppSettings } from "@/types/app";
import { Instrument } from "@/types/instrument";
import { Account } from "@/types/account";
import { DailyJournalEntry } from "@/types/journal";
import { CustomTag } from "@/types/tag";
import { loadState, saveState } from "@/lib/storage/local";
import {
  registerSyncSource,
  schedulePush,
  syncFromServer,
} from "@/lib/sync/remote";
import type { SyncStatus, SyncSnapshot } from "@/lib/sync/remote";
import { useResearchStore } from "@/lib/store/research";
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
  SEED_JOURNAL,
  SEED_STRATEGY_1,
  SEED_STRATEGY_2,
  SEED_TRADES,
} from "@/lib/seed";
import { DEMO_MODE, buildDemoState } from "@/lib/demo";
import { computeTradeDerived } from "@/lib/calculations/trade";
import { computeSetupScore } from "@/lib/calculations/grading";

export interface PersistedJournalData {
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

interface JournalState extends PersistedJournalData {
  hydrated: boolean;

  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;

  hydrate: () => void;
  persist: () => void;

  addTrade: (input: NewTrade) => Trade;
  updateTrade: (id: string, input: Partial<NewTrade>) => void;
  deleteTrade: (id: string) => void;

  addBacktest: (
    input: Omit<BacktestSession, "id" | "createdAt" | "updatedAt">,
  ) => BacktestSession;
  updateBacktest: (id: string, input: Partial<BacktestSession>) => void;
  deleteBacktest: (id: string) => void;
  setActiveBacktest: (id: string) => void;

  addStrategy: (
    input: Omit<StrategyTemplate, "id" | "createdAt" | "updatedAt">,
  ) => StrategyTemplate;
  updateStrategy: (id: string, input: Partial<StrategyTemplate>) => void;
  deleteStrategy: (id: string) => void;

  addInstrument: (
    input: Omit<Instrument, "id" | "createdAt" | "updatedAt">,
  ) => Instrument;
  updateInstrument: (id: string, input: Partial<Instrument>) => void;
  deleteInstrument: (id: string) => void;
  toggleFavorite: (symbol: string) => void;
  markInstrumentUsed: (symbol: string) => void;

  addAccount: (
    input: Omit<Account, "id" | "createdAt" | "updatedAt">,
  ) => Account;
  updateAccount: (id: string, input: Partial<Account>) => void;
  deleteAccount: (id: string) => void;

  addJournal: (
    input: Omit<DailyJournalEntry, "id" | "createdAt" | "updatedAt">,
  ) => DailyJournalEntry;
  updateJournal: (id: string, input: Partial<DailyJournalEntry>) => void;
  deleteJournal: (id: string) => void;

  addTag: (input: Pick<CustomTag, "name" | "category" | "color">) => CustomTag;
  deleteTag: (id: string) => void;

  updateSettings: (input: Partial<AppSettings>) => void;

  importData: (data: Partial<PersistedJournalData>) => void;
  resetToSeed: () => void;
}

const DEFAULT_SETTINGS: AppSettings = {
  accountSize: 10000,
  riskPerTrade: 25,
  riskModel: "FIXED",
  riskPercent: 0,
  pipSize: 0.1,
  pointSize: 0.01,
  activeBacktestId: SEED_BACKTEST.id,
  defaultAccountId: SEED_ACCOUNT.id,
};

const SEED_STATE: PersistedJournalData = {
  trades: SEED_TRADES,
  backtests: [
    SEED_BACKTEST,
    SEED_BACKTEST_BTC,
    SEED_BACKTEST_NAS,
    SEED_BACKTEST_EUR,
  ],
  strategies: [SEED_STRATEGY_1, SEED_STRATEGY_2],
  instruments: SEED_INSTRUMENTS,
  accounts: [SEED_ACCOUNT, SEED_ACCOUNT_CRYPTO],
  journalEntries: SEED_JOURNAL,
  customTags: SEED_CUSTOM_TAGS,
  favoriteInstruments: SEED_FAVORITES,
  recentInstruments: [],
  settings: DEFAULT_SETTINGS,
};

const SYNC_META_KEY = "gold-journal:sync-meta:v2";

function resolveBalanceBefore(
  trades: Trade[],
  backtests: BacktestSession[],
  accounts: Account[],
  backtestId: string,
  accountId: string | null,
  date: string,
  time: string,
  skipId?: string,
): number {
  const backtest = backtests.find((b) => b.id === backtestId);
  let start = backtest?.startingBalance ?? 10000;
  if (accountId) {
    const account = accounts.find((a) => a.id === accountId);
    if (account) start = account.startingBalance;
  }
  const prior = trades
    .filter((t) => t.backtestId === backtestId && t.id !== skipId)
    .filter((t) => {
      const ta = new Date(t.date + "T" + (t.time || "00:00")).getTime();
      const cur = new Date(date + "T" + (time || "00:00")).getTime();
      return ta < cur;
    });
  return start + prior.reduce((sum, t) => sum + t.pnl, 0);
}

function computeDerivedTrade(
  input: NewTrade,
  backtests: BacktestSession[],
  accounts: Account[],
  trades: Trade[],
  existing?: Trade,
) {
  const derived = computeTradeDerived({
    direction: input.direction,
    entry: input.entry,
    stopLoss: input.stopLoss,
    takeProfit: input.takeProfit,
    status: input.status,
    riskAmount: input.riskAmount,
    manualPnl: input.manualPnl,
    exitPrice: input.exitPrice,
    partialExits: input.partialExits,
  });

  const category = TRADE_CATEGORIES.includes(input.category)
    ? input.category
    : "REAL";
  const isRealTrade = category === "REAL";
  const isBacktestOnly = !isRealTrade;

  const balance = resolveBalanceBefore(
    trades,
    backtests,
    accounts,
    input.backtestId,
    input.accountId,
    input.date,
    input.time,
    existing?.id,
  );
  const pnlPercentage = balance > 0 ? (derived.pnl / balance) * 100 : 0;

  const scoring = computeSetupScore({
    htfBias: input.htfBias,
    ltfBias: input.ltfBias,
    htfAlignment: input.htfAlignment,
    orderBlocks: input.orderBlocks,
    inducement: input.inducement,
    liquidityEvents: input.liquidityEvents,
    confirmations: input.confirmations,
  });

  return {
    ...derived,
    isRealTrade,
    isBacktestOnly,
    pnlPercentage,
    setupScore: scoring.score,
    setupGrade: scoring.grade,
  };
}

export const useJournalStore = create<JournalState>((set, get) => ({
  trades: [],
  backtests: [],
  strategies: [],
  instruments: [],
  accounts: [],
  journalEntries: [],
  customTags: [],
  favoriteInstruments: [],
  recentInstruments: [],
  settings: DEFAULT_SETTINGS,
  hydrated: false,
  syncStatus: "idle",
  syncError: null,
  lastSyncedAt: null,

  hydrate: () => {
    if (get().hydrated) return;
    if (DEMO_MODE) {
      set({ ...buildDemoState(), hydrated: true });
      return;
    }
    const persisted = loadState();
    if (persisted && persisted.backtests) {
      const instruments =
        (persisted.instruments as Instrument[]).length > 0
          ? (persisted.instruments as Instrument[])
          : SEED_INSTRUMENTS;
      set({
        trades: (persisted.trades as Trade[]) ?? [],
        backtests: (persisted.backtests as BacktestSession[]) ?? [],
        strategies: (persisted.strategies as StrategyTemplate[]) ?? [],
        instruments,
        accounts: (persisted.accounts as Account[]) ?? [],
        journalEntries: (persisted.journalEntries as DailyJournalEntry[]) ?? [],
        customTags: (persisted.customTags as CustomTag[]) ?? [],
        favoriteInstruments:
          (persisted.favoriteInstruments as string[]) ??
          instruments.filter((i) => i.favorite).map((i) => i.symbol),
        recentInstruments: (persisted.recentInstruments as string[]) ?? [],
        settings: (persisted.settings as AppSettings) ?? DEFAULT_SETTINGS,
        hydrated: true,
      });
    } else {
      set({ ...SEED_STATE, hydrated: true });
    }
    // Reconcile with the server in the background. On a fresh client the
    // server state is authoritative; otherwise newest timestamp wins.
    void syncFromServer();
  },

  persist: () => {
    const {
      trades,
      backtests,
      strategies,
      instruments,
      accounts,
      journalEntries,
      customTags,
      favoriteInstruments,
      recentInstruments,
      settings,
    } = get();
    saveState({
      trades,
      backtests,
      strategies,
      instruments,
      accounts,
      journalEntries,
      customTags,
      favoriteInstruments,
      recentInstruments,
      settings,
    });
    schedulePush();
  },

  addTrade: (input) => {
    const derived = computeDerivedTrade(
      input,
      get().backtests,
      get().accounts,
      get().trades,
    );
    const tradeNumber =
      get().trades.filter((t) => t.backtestId === input.backtestId).length + 1;
    const { manualPnl: _manualPnl, ...cleanInput } = input;
    void _manualPnl;
    const trade: Trade = {
      ...(cleanInput as Omit<NewTrade, "manualPnl">),
      tradeNumber,
      plannedRR: derived.plannedRR,
      realizedRR: derived.realizedRR,
      maxRR: input.maxRR ?? null,
      maxFavorablePrice: input.maxFavorablePrice ?? null,
      maxRRRecordedAt: input.maxRRRecordedAt ?? null,
      priceDistance: derived.priceDistance,
      pnl: derived.pnl,
      pnlPercentage: derived.pnlPercentage,
      rMultiple: derived.rMultiple,
      result: derived.result,
      isRealTrade: derived.isRealTrade,
      isBacktestOnly: derived.isBacktestOnly,
      exitPrice: input.exitPrice ?? null,
      setupScore: derived.setupScore,
      setupGrade: derived.setupGrade,
      id: nanoid(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const recent = [
      trade.symbol,
      ...get().recentInstruments.filter((s) => s !== trade.symbol),
    ].slice(0, 8);
    set((state) => ({
      trades: [...state.trades, trade],
      recentInstruments: recent,
    }));
    get().persist();
    return trade;
  },

  updateTrade: (id, input) => {
    set((state) => ({
      trades: state.trades.map((t) => {
        if (t.id !== id) return t;
        const merged = { ...t, ...input } as Trade;
        const derived = computeDerivedTrade(
          merged,
          state.backtests,
          state.accounts,
          state.trades,
          t,
        );
        const tradeNumber =
          state.trades.filter(
            (x) =>
              (x.backtestId === merged.backtestId &&
                x.date + x.time < merged.date + merged.time) ||
              (x.backtestId === merged.backtestId &&
                x.date + x.time === merged.date + merged.time &&
                x.id <= id),
          ).length + 1;
        return {
          ...merged,
          tradeNumber,
          plannedRR: derived.plannedRR,
          realizedRR: derived.realizedRR,
          maxRR: merged.maxRR ?? null,
          maxFavorablePrice: merged.maxFavorablePrice ?? null,
          maxRRRecordedAt: merged.maxRRRecordedAt ?? null,
          priceDistance: derived.priceDistance,
          pnl: derived.pnl,
          pnlPercentage: derived.pnlPercentage,
          rMultiple: derived.rMultiple,
          result: derived.result,
          isRealTrade: derived.isRealTrade,
          isBacktestOnly: derived.isBacktestOnly,
          exitPrice: merged.exitPrice ?? null,
          setupScore: derived.setupScore,
          setupGrade: derived.setupGrade,
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
    get().persist();
  },

  deleteTrade: (id) => {
    const t = get().trades.find((x) => x.id === id);
    set((state) => ({ trades: state.trades.filter((x) => x.id !== id) }));
    if (t) get().markInstrumentUsed(t.symbol);
    get().persist();
  },

  addBacktest: (input) => {
    const backtest: BacktestSession = {
      ...input,
      id: nanoid(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set((state) => ({ backtests: [...state.backtests, backtest] }));
    get().persist();
    return backtest;
  },

  updateBacktest: (id, input) => {
    set((state) => ({
      backtests: state.backtests.map((b) =>
        b.id === id
          ? { ...b, ...input, updatedAt: new Date().toISOString() }
          : b,
      ),
    }));
    get().persist();
  },

  deleteBacktest: (id) => {
    const b = get().backtests.find((x) => x.id === id);
    set((state) => ({
      backtests: state.backtests.filter((b) => b.id !== id),
      trades: state.trades.filter((t) => t.backtestId !== id),
    }));
    if (b && get().settings.activeBacktestId === id) {
      get().updateSettings({
        activeBacktestId:
          get().backtests.filter((x) => x.id !== id)[0]?.id ?? null,
      });
    }
    get().persist();
  },

  setActiveBacktest: (id) => {
    set((state) => ({ settings: { ...state.settings, activeBacktestId: id } }));
    get().persist();
  },

  addStrategy: (input) => {
    const strategy: StrategyTemplate = {
      ...input,
      id: nanoid(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set((state) => ({ strategies: [...state.strategies, strategy] }));
    get().persist();
    return strategy;
  },

  updateStrategy: (id, input) => {
    set((state) => ({
      strategies: state.strategies.map((s) =>
        s.id === id
          ? { ...s, ...input, updatedAt: new Date().toISOString() }
          : s,
      ),
    }));
    get().persist();
  },

  deleteStrategy: (id) => {
    const touched = new Date().toISOString();
    set((state) => ({
      strategies: state.strategies.filter((s) => s.id !== id),
      backtests: state.backtests.map((b) =>
        b.strategyId === id ? { ...b, strategyId: null } : b,
      ),
      trades: state.trades.map((t) =>
        t.strategyId === id
          ? { ...t, strategyId: null, updatedAt: touched }
          : t,
      ),
    }));
    get().persist();
  },

  addInstrument: (input) => {
    const symbol = input.symbol.toUpperCase();
    const existing = get().instruments.find((i) => i.symbol === symbol);
    if (existing) return existing;
    const instrument: Instrument = {
      ...input,
      symbol,
      id: `inst-${symbol.toLowerCase()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set((state) => ({ instruments: [...state.instruments, instrument] }));
    get().persist();
    return instrument;
  },

  updateInstrument: (id, input) => {
    set((state) => ({
      instruments: state.instruments.map((i) =>
        i.id === id
          ? { ...i, ...input, updatedAt: new Date().toISOString() }
          : i,
      ),
    }));
    get().persist();
  },

  deleteInstrument: (id) => {
    const touched = new Date().toISOString();
    set((state) => {
      const inst = state.instruments.find((i) => i.id === id);
      return {
        instruments: state.instruments.filter((i) => i.id !== id),
        backtests: state.backtests.map((b) =>
          b.instrumentId === id ? { ...b, instrumentId: null } : b,
        ),
        trades: state.trades.map((t) =>
          t.instrumentId === id
            ? { ...t, instrumentId: null, updatedAt: touched }
            : t,
        ),
        favoriteInstruments: inst
          ? state.favoriteInstruments.filter((s) => s !== inst.symbol)
          : state.favoriteInstruments,
      };
    });
    get().persist();
  },

  toggleFavorite: (symbol) => {
    const favorites = get().favoriteInstruments;
    set({
      favoriteInstruments: favorites.includes(symbol)
        ? favorites.filter((s) => s !== symbol)
        : [...favorites, symbol],
    });
    get().persist();
  },

  markInstrumentUsed: (symbol) => {
    const recent = [
      symbol,
      ...get().recentInstruments.filter((s) => s !== symbol),
    ].slice(0, 10);
    set({ recentInstruments: recent });
  },

  addAccount: (input) => {
    const account: Account = {
      ...input,
      id: nanoid(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set((state) => ({ accounts: [...state.accounts, account] }));
    get().persist();
    return account;
  },

  updateAccount: (id, input) => {
    set((state) => ({
      accounts: state.accounts.map((a) =>
        a.id === id
          ? { ...a, ...input, updatedAt: new Date().toISOString() }
          : a,
      ),
    }));
    get().persist();
  },

  deleteAccount: (id) => {
    const touched = new Date().toISOString();
    set((state) => ({
      accounts: state.accounts.filter((a) => a.id !== id),
      backtests: state.backtests.map((b) =>
        b.accountId === id ? { ...b, accountId: null } : b,
      ),
      trades: state.trades.map((t) =>
        t.accountId === id ? { ...t, accountId: null, updatedAt: touched } : t,
      ),
      settings:
        state.settings.defaultAccountId === id
          ? { ...state.settings, defaultAccountId: null }
          : state.settings,
    }));
    get().persist();
  },

  addJournal: (input) => {
    const entry: DailyJournalEntry = {
      ...input,
      id: nanoid(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set((state) => ({ journalEntries: [...state.journalEntries, entry] }));
    get().persist();
    return entry;
  },

  updateJournal: (id, input) => {
    set((state) => ({
      journalEntries: state.journalEntries.map((e) =>
        e.id === id
          ? { ...e, ...input, updatedAt: new Date().toISOString() }
          : e,
      ),
    }));
    get().persist();
  },

  deleteJournal: (id) => {
    set((state) => ({
      journalEntries: state.journalEntries.filter((e) => e.id !== id),
    }));
    get().persist();
  },

  addTag: (input) => {
    const existing = get().customTags.find(
      (t) => t.name.toLowerCase() === input.name.trim().toLowerCase(),
    );
    if (existing) return existing;
    const tag: CustomTag = {
      ...input,
      name: input.name.trim(),
      id: nanoid(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set((state) => ({ customTags: [...state.customTags, tag] }));
    get().persist();
    return tag;
  },

  deleteTag: (id) => {
    set((state) => ({
      customTags: state.customTags.filter((t) => t.id !== id),
    }));
    get().persist();
  },

  updateSettings: (input) => {
    set((state) => ({ settings: { ...state.settings, ...input } }));
    get().persist();
  },

  importData: (data) => {
    const current = get();
    set({
      trades: (data.trades as Trade[]) ?? current.trades,
      backtests: (data.backtests as BacktestSession[]) ?? current.backtests,
      strategies: (data.strategies as StrategyTemplate[]) ?? current.strategies,
      instruments:
        ((data.instruments as Instrument[]) ?? []).length > 0
          ? (data.instruments as Instrument[])
          : current.instruments,
      accounts: (data.accounts as Account[]) ?? current.accounts,
      journalEntries:
        (data.journalEntries as DailyJournalEntry[]) ?? current.journalEntries,
      customTags: (data.customTags as CustomTag[]) ?? current.customTags,
      favoriteInstruments:
        (data.favoriteInstruments as string[]) ?? current.favoriteInstruments,
      recentInstruments:
        (data.recentInstruments as string[]) ?? current.recentInstruments,
      settings: (data.settings as AppSettings) ?? current.settings,
    });
    get().persist();
  },

  resetToSeed: () => {
    set({ ...SEED_STATE, hydrated: true });
    get().persist();
  },
}));

function safeLocalGet(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeLocalSet(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore quota / privacy-mode errors
  }
}

registerSyncSource({
  read(): SyncSnapshot {
    const s = useJournalStore.getState();
    const r = useResearchStore.getState();
    return {
      journal: {
        trades: s.trades,
        backtests: s.backtests,
        strategies: s.strategies,
        instruments: s.instruments,
        accounts: s.accounts,
        journalEntries: s.journalEntries,
        customTags: s.customTags,
        favoriteInstruments: s.favoriteInstruments,
        recentInstruments: s.recentInstruments,
        settings: s.settings,
      },
      research: {
        savedFilters: r.savedFilters,
        snapshots: r.snapshots,
      },
    };
  },
  write(snapshot: SyncSnapshot) {
    const j = snapshot.journal;
    const instruments =
      j.instruments && j.instruments.length > 0
        ? j.instruments
        : SEED_INSTRUMENTS;
    useJournalStore.setState({
      trades: j.trades ?? [],
      backtests: j.backtests ?? [],
      strategies: j.strategies ?? [],
      instruments,
      accounts: j.accounts ?? [],
      journalEntries: j.journalEntries ?? [],
      customTags: j.customTags ?? [],
      favoriteInstruments: j.favoriteInstruments ?? [],
      recentInstruments: j.recentInstruments ?? [],
      settings: j.settings ?? DEFAULT_SETTINGS,
      hydrated: true,
    });
    useResearchStore.setState({
      savedFilters: snapshot.research?.savedFilters ?? [],
      snapshots: snapshot.research?.snapshots ?? [],
    });
    saveState({
      trades: j.trades ?? [],
      backtests: j.backtests ?? [],
      strategies: j.strategies ?? [],
      instruments,
      accounts: j.accounts ?? [],
      journalEntries: j.journalEntries ?? [],
      customTags: j.customTags ?? [],
      favoriteInstruments: j.favoriteInstruments ?? [],
      recentInstruments: j.recentInstruments ?? [],
      settings: j.settings ?? DEFAULT_SETTINGS,
    });
  },
  getLocalUpdatedAt() {
    return safeLocalGet(SYNC_META_KEY);
  },
  setLocalUpdatedAt(ts) {
    safeLocalSet(SYNC_META_KEY, ts);
  },
  setStatus(status, error, lastSyncedAt) {
    useJournalStore.setState({
      syncStatus: status,
      syncError: error ?? null,
      lastSyncedAt: lastSyncedAt ?? useJournalStore.getState().lastSyncedAt,
    });
  },
});

export function formatBalanceForCurrency(
  value: number,
  currency: string,
): string {
  const sign = value < 0 ? "-" : value > 0 ? "+" : "";
  const symbol = currency === "USDT" ? "₮" : "$";
  return `${sign}${symbol}${Math.abs(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
