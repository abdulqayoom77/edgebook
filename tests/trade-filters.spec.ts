import { beforeEach, describe, expect, it } from "vitest";
import { useJournalStore } from "@/lib/store";
import { useUIStore } from "@/lib/store/ui";
import {
  DEFAULT_TRADE_FILTERS,
  describeTradeScope,
  filterTrades,
} from "@/lib/tradeFilters";
import { makeBacktestInput, makeTradeInput, reset } from "./helpers";
import type { Trade } from "@/types/trade";
import type { TradeTypeFilter } from "@/lib/tradeFilters";

beforeEach(() => reset());

describe("shared trade filters — canonical dataset, explicit scope", () => {
  it("defaults to All trade types + All sessions", () => {
    expect(DEFAULT_TRADE_FILTERS).toEqual({ tradeType: "ALL", session: "ALL" });
  });

  it("ALL includes REAL/BACKTEST/PAPER and excludes CHART_MARKUP", () => {
    const { trades } = useJournalStore.getState();
    const all = filterTrades(trades, { tradeType: "ALL", session: "ALL" }, null);
    const markup = filterTrades(trades, { tradeType: "CHART_MARKUP", session: "ALL" }, null);
    const real = filterTrades(trades, { tradeType: "REAL", session: "ALL" }, null);
    const backtest = filterTrades(trades, { tradeType: "BACKTEST", session: "ALL" }, null);
    const paper = filterTrades(trades, { tradeType: "PAPER", session: "ALL" }, null);

    expect(all.length).toBe(trades.length - markup.length);
    expect(all.every((t) => t.category !== "CHART_MARKUP")).toBe(true);
    expect(real.every((t) => t.category === "REAL")).toBe(true);
    expect(backtest.every((t) => t.category === "BACKTEST")).toBe(true);
    expect(paper.every((t) => t.category === "PAPER")).toBe(true);
    expect(markup.every((t) => t.category === "CHART_MARKUP")).toBe(true);
  });

  it("sessions scope to CURRENT or a specific session when explicitly selected", () => {
    const store = useJournalStore.getState();
    const btA = store.addBacktest(makeBacktestInput({ name: "Session A", month: "March 2026" }));
    const btB = store.addBacktest(makeBacktestInput({ name: "Session B", month: "April 2026" }));
    store.addTrade(makeTradeInput({ backtestId: btA.id, category: "BACKTEST" }));
    store.addTrade(makeTradeInput({ backtestId: btB.id, category: "BACKTEST" }));

    const { trades } = useJournalStore.getState();
    const allSessions = filterTrades(trades, { tradeType: "ALL", session: "ALL" }, btA.id);
    const current = filterTrades(trades, { tradeType: "ALL", session: "CURRENT" }, btA.id);
    const sessionB = filterTrades(trades, { tradeType: "ALL", session: btB.id }, btA.id);

    expect(allSessions.some((t) => t.backtestId === btA.id)).toBe(true);
    expect(allSessions.some((t) => t.backtestId === btB.id)).toBe(true);
    expect(current.every((t) => t.backtestId === btA.id)).toBe(true);
    expect(sessionB.every((t) => t.backtestId === btB.id)).toBe(true);
  });
});

describe("regression — the exact backtest-trade bug", () => {
  it("a new BTCUSDT BACKTEST trade is counted under All + Backtest and hidden only under Real", () => {
    const store = useJournalStore.getState();
    const bt = store.addBacktest(makeBacktestInput({ name: "BTC Session", symbol: "BTCUSDT" }));

    const count = (type: TradeTypeFilter, source: Trade[]) =>
      filterTrades(source, { tradeType: type, session: "ALL" }, bt.id).length;

    const allBefore = count("ALL", store.trades);
    const btBefore = count("BACKTEST", store.trades);
    const realBefore = count("REAL", store.trades);

    const trade = store.addTrade(
      makeTradeInput({ backtestId: bt.id, symbol: "BTCUSDT", direction: "BUY", category: "BACKTEST" })
    );
    expect(trade.category).toBe("BACKTEST");
    expect(useJournalStore.getState().trades.find((t) => t.id === trade.id)?.isRealTrade).toBe(false);

    const current = useJournalStore.getState();
    const allAfter = filterTrades(current.trades, { tradeType: "ALL", session: "ALL" }, bt.id);
    expect(allAfter.length).toBe(allBefore + 1);
    expect(count("BACKTEST", current.trades)).toBe(btBefore + 1);
    expect(count("REAL", current.trades)).toBe(realBefore);
    expect(allAfter.some((t) => t.id === trade.id && t.symbol === "BTCUSDT")).toBe(true);
    expect(
      filterTrades(current.trades, { tradeType: "BACKTEST", session: "ALL" }, bt.id).some((t) => t.id === trade.id)
    ).toBe(true);
  });
});

describe("scope labels and UI store wiring", () => {
  it("describeTradeScope names the active scope", () => {
    const backtests = [{ id: "x", name: "Session X" }];
    expect(describeTradeScope({ tradeType: "ALL", session: "ALL" }, backtests, backtests[0])).toBe(
      "Trade Type: All · Session: All Sessions"
    );
    expect(describeTradeScope({ tradeType: "BACKTEST", session: "CURRENT" }, backtests, backtests[0])).toBe(
      "Trade Type: Backtest · Session: Session X"
    );
  });

  it("UI store exposes the shared default scope and updates it", () => {
    expect(useUIStore.getState().tradeFilters).toEqual(DEFAULT_TRADE_FILTERS);
    useUIStore.getState().setTradeFilters({ tradeType: "BACKTEST", session: "CURRENT" });
    expect(useUIStore.getState().tradeFilters).toEqual({ tradeType: "BACKTEST", session: "CURRENT" });
  });
});