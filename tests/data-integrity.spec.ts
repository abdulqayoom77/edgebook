import { beforeEach, describe, expect, it } from "vitest";
import { useJournalStore } from "@/lib/store";
import { computeStats } from "@/lib/calculations/stats";
import { emptyFilter, filterTrades } from "@/lib/research/filters";
import type { ResearchFilter } from "@/lib/research/types";
import {
  makeBacktestInput,
  makeStrategyInput,
  makeTradeInput,
  reset,
} from "./helpers";

beforeEach(() => reset());

describe("CRUD propagation (single source of truth)", () => {
  it("adds a trade whose derived fields flow into stats, then delete restores it", () => {
    const backtestId = "backtest-sep-2025";
    const scope = () =>
      useJournalStore
        .getState()
        .trades.filter((t) => t.backtestId === backtestId && t.category !== "CHART_MARKUP");
    const statsBefore = computeStats(scope());

    const added = useJournalStore.getState().addTrade(makeTradeInput({ backtestId }));
    expect(added.status).toBe("TP");
    expect(added.pnl).toBeCloseTo(added.rMultiple * added.riskAmount, 6);
    expect(added.tradeNumber).toBeGreaterThan(0);

    const tradesAfter = useJournalStore.getState().trades;
    expect(tradesAfter.map((t) => t.id)).toContain(added.id);

    const statsAfter = computeStats(scope());
    expect(statsAfter.totalTrades).toBe(statsBefore.totalTrades + 1);
    expect(statsAfter.netPnl - statsBefore.netPnl).toBeCloseTo(added.pnl, 6);

    useJournalStore.getState().deleteTrade(added.id);
    expect(useJournalStore.getState().trades).toHaveLength(tradesAfter.length - 1);
    expect(computeStats(scope())).toEqual(statsBefore);
  });

  it("updates a trade in place and re-derives pnl", () => {
    const added = useJournalStore.getState().addTrade(makeTradeInput());
    useJournalStore.getState().updateTrade(added.id, { status: "SL", exitPrice: 2895 });
    const updated = useJournalStore.getState().trades.find((t) => t.id === added.id)!;
    expect(updated.result).toBe("SL");
    expect(updated.pnl).toBeCloseTo(-updated.riskAmount, 6);
  });
});

describe("shared filter is authoritative", () => {
  it("filterTrades matches a hand-rolled predicate for the same criteria", () => {
    const trades = useJournalStore.getState().trades;
    const filter: ResearchFilter = {
      ...emptyFilter(),
      directions: ["BUY"],
      sessions: ["London"],
      assetClasses: ["METALS"],
    };
    const viaShared = filterTrades(trades, filter);
    const viaManual = trades.filter(
      (t) =>
        t.status !== "Cancelled" &&
        t.direction === "BUY" &&
        t.session === "London" &&
        t.assetClass === "METALS"
    );
    expect(viaShared).toEqual(viaManual);
  });
});

describe("delete-safety (no dangling references)", () => {
  it("deleteAccount nulls accountId on trades/backtests and clears defaultAccountId", () => {
    const store = useJournalStore.getState();
    const acc = store.addAccount({
      name: "Test",
      startingBalance: 5000,
      currency: "USD",
      timezone: "UTC",
      riskModel: "FIXED",
      riskPerTrade: 25,
      riskPercent: 0,
      dailyLossLimit: null,
      maxDrawdownPct: null,
    });
    store.updateSettings({ defaultAccountId: acc.id });
    const bt = store.addBacktest(makeBacktestInput({ accountId: acc.id }));
    const trade = store.addTrade(makeTradeInput({ accountId: acc.id }));

    store.deleteAccount(acc.id);
    const s = useJournalStore.getState();
    expect(s.accounts.find((a) => a.id === acc.id)).toBeUndefined();
    expect(s.settings.defaultAccountId).toBeNull();
    expect(s.backtests.find((b) => b.id === bt.id)?.accountId).toBeNull();
    expect(s.trades.find((t) => t.id === trade.id)?.accountId).toBeNull();
  });

  it("deleteStrategy nulls strategyId on referencing backtests and trades", () => {
    const store = useJournalStore.getState();
    const strat = store.addStrategy(makeStrategyInput({ name: "Temp" }));
    const bt = store.addBacktest(makeBacktestInput({ strategyId: strat.id }));
    const trade = store.addTrade(makeTradeInput({ strategyId: strat.id }));

    store.deleteStrategy(strat.id);
    const s = useJournalStore.getState();
    expect(s.strategies.find((x) => x.id === strat.id)).toBeUndefined();
    expect(s.backtests.find((b) => b.id === bt.id)?.strategyId).toBeNull();
    expect(s.trades.find((t) => t.id === trade.id)?.strategyId).toBeNull();
  });

  it("deleteInstrument clears instrument refs and favorite symbols", () => {
    const store = useJournalStore.getState();
    const bt = store.addBacktest(makeBacktestInput({}));
    const trade = store.addTrade(makeTradeInput({ backtestId: bt.id }));
    store.toggleFavorite("XAUUSD");

    store.deleteInstrument("inst-xauusd");
    const s = useJournalStore.getState();
    expect(s.instruments.find((i) => i.id === "inst-xauusd")).toBeUndefined();
    expect(s.favoriteInstruments).not.toContain("XAUUSD");
    expect(s.backtests.find((b) => b.id === bt.id)?.instrumentId).toBeNull();
    expect(s.trades.find((t) => t.id === trade.id)?.instrumentId).toBeNull();
  });

  it("deleteBacktest cascades its trades and detaches activeBacktestId", () => {
    const store = useJournalStore.getState();
    const bt = store.addBacktest(makeBacktestInput({}));
    store.updateSettings({ activeBacktestId: bt.id });
    const t1 = store.addTrade(makeTradeInput({ backtestId: bt.id }));
    const t2 = store.addTrade(makeTradeInput({ backtestId: bt.id }));

    store.deleteBacktest(bt.id);
    const s = useJournalStore.getState();
    expect(s.backtests.find((b) => b.id === bt.id)).toBeUndefined();
    expect(s.trades.find((t) => t.id === t1.id)).toBeUndefined();
    expect(s.trades.find((t) => t.id === t2.id)).toBeUndefined();
    expect(s.settings.activeBacktestId).not.toBe(bt.id);
  });
});

describe("import/export integrity", () => {
  it("importData restores every slice exactly", () => {
    const st = useJournalStore.getState();
    const payload = {
      trades: st.trades,
      backtests: st.backtests,
      strategies: st.strategies,
      instruments: st.instruments,
      accounts: st.accounts,
      journalEntries: st.journalEntries,
      customTags: st.customTags,
      favoriteInstruments: st.favoriteInstruments,
      recentInstruments: st.recentInstruments,
      settings: st.settings,
    };
    useJournalStore.setState({
      trades: [],
      backtests: [],
      strategies: [],
      instruments: [],
      accounts: [],
      journalEntries: [],
      customTags: [],
      favoriteInstruments: [],
      recentInstruments: [],
    });
    useJournalStore.getState().importData(payload);

    const s = useJournalStore.getState();
    expect(JSON.stringify(s.trades)).toBe(JSON.stringify(payload.trades));
    expect(JSON.stringify(s.backtests)).toBe(JSON.stringify(payload.backtests));
    expect(JSON.stringify(s.strategies)).toBe(JSON.stringify(payload.strategies));
    expect(JSON.stringify(s.instruments)).toBe(JSON.stringify(payload.instruments));
    expect(JSON.stringify(s.accounts)).toBe(JSON.stringify(payload.accounts));
    expect(JSON.stringify(s.journalEntries)).toBe(JSON.stringify(payload.journalEntries));
    expect(JSON.stringify(s.customTags)).toBe(JSON.stringify(payload.customTags));
    expect(JSON.stringify(s.favoriteInstruments)).toBe(JSON.stringify(payload.favoriteInstruments));
    expect(JSON.stringify(s.settings)).toBe(JSON.stringify(payload.settings));
  });
});