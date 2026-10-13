import { describe, expect, it } from "vitest";
import {
  calculateMaxRR,
  calculatePlannedRR,
  calculatePotentialDifference,
} from "@/lib/calculations/trade";
import { analyzeMaxRR, analyzeSet } from "@/lib/research/engine";
import { useJournalStore } from "@/lib/store";
import { makeTradeInput, reset } from "./helpers";

describe("strategy potential calculations", () => {
  it("calculates planned RR from entry, stop and target", () => {
    expect(calculatePlannedRR(100, 90, 120)).toBe(2);
  });

  it("calculates maximum RR for long and short trades", () => {
    expect(calculateMaxRR("BUY", 100, 90, 140)).toBe(4);
    expect(calculateMaxRR("SELL", 100, 110, 70)).toBe(3);
  });

  it("keeps missing potential unrecorded and computes neutral difference", () => {
    expect(calculateMaxRR("BUY", 100, 100, 140)).toBeNull();
    expect(calculatePotentialDifference(null, 2)).toBeNull();
    expect(calculatePotentialDifference(5, 2)).toBe(3);
  });

  it("summarizes only trades with recorded maximum RR", () => {
    const trades = [
      { ...makeTradeInput(), maxRR: 5 },
      { ...makeTradeInput(), maxRR: 2 },
      { ...makeTradeInput(), maxRR: null },
    ].map((input, index) => ({
      ...input,
      id: `test-${index}`,
      tradeNumber: index + 1,
      plannedRR: 2,
      realizedRR: 2,
      priceDistance: 10,
      pnl: 50,
      pnlPercentage: 0.5,
      rMultiple: 2,
      result: "TP" as const,
      isRealTrade: true,
      isBacktestOnly: false,
      createdAt: "2026-03-10T09:15:00.000Z",
      updatedAt: "2026-03-10T09:15:00.000Z",
    }));
    const summary = analyzeMaxRR(trades);
    expect(summary.recordedTrades).toBe(2);
    expect(summary.average).toBe(3.5);
    expect(summary.median).toBe(3.5);
    expect(summary.thresholds.find((item) => item.threshold === 3)?.count).toBe(
      1,
    );

    const set = analyzeSet(trades);
    expect(set.maxRRRecorded).toBe(2);
    expect(set.averageMaxRR).toBe(3.5);
    expect(set.medianMaxRR).toBe(3.5);
    expect(set.highestMaxRR).toBe(5);
  });

  it("stores max RR without changing realized R or P&L", () => {
    reset();
    const trade = useJournalStore
      .getState()
      .addTrade(makeTradeInput({ maxRR: 5 }));
    expect(trade.maxRR).toBe(5);
    expect(trade.realizedRR).toBe(3);
    expect(trade.rMultiple).toBe(3);
    expect(trade.pnl).toBe(75);

    useJournalStore.getState().updateTrade(trade.id, { maxRR: 6 });
    const updated = useJournalStore
      .getState()
      .trades.find((item) => item.id === trade.id);
    expect(updated?.maxRR).toBe(6);
    expect(updated?.realizedRR).toBe(3);
    expect(updated?.pnl).toBe(75);
  });
});
