import { beforeEach, describe, expect, it } from "vitest";
import { useJournalStore } from "@/lib/store";
import { hasErrors, runConsistencyDiagnostics } from "@/lib/diagnostics";
import type { PersistedJournalData } from "@/lib/store";
import { reset } from "./helpers";

beforeEach(() => reset());

function data(): PersistedJournalData {
  const s = useJournalStore.getState();
  return {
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
  };
}

describe("consistency diagnostic", () => {
  it("seed state is internally consistent (no errors)", () => {
    const issues = runConsistencyDiagnostics(data());
    expect(hasErrors(issues)).toBe(false);
    expect(issues.filter((i) => i.severity === "error")).toEqual([]);
  });

  it("flags a dangling account reference", () => {
    const d = data();
    const broken = { ...d, trades: [{ ...d.trades[0], accountId: "missing-account" }, ...d.trades.slice(1)] };
    const issues = runConsistencyDiagnostics(broken);
    expect(issues.some((i) => i.severity === "error" && i.message.includes("missing account"))).toBe(true);
  });

  it("flags a pnl/rMultiple inconsistency", () => {
    const d = data();
    const tp = d.trades.find((t) => t.status === "TP");
    if (!tp) throw new Error("Seed requires at least one TP trade.");
    const broken = { ...d, trades: [{ ...tp, pnl: 9999 }, ...d.trades.filter((t) => t.id !== tp.id)] };
    const issues = runConsistencyDiagnostics(broken);
    expect(issues.some((i) => i.severity === "error" && i.message.includes("does not match rMultiple"))).toBe(true);
  });

  it("flags an activeBacktestId that no longer exists", () => {
    const d = data();
    const broken = { ...d, settings: { ...d.settings, activeBacktestId: "ghost-backtest" } };
    const issues = runConsistencyDiagnostics(broken);
    expect(issues.some((i) => i.severity === "error" && i.scope === "settings")).toBe(true);
  });
});