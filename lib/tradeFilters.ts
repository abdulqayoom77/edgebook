import { Trade, TRADE_CATEGORY_LABELS } from "@/types/trade";

/** Explicit trade-type scope for performance pages. "ALL" is NOT "all rows":
 *  it means real + backtest + paper. Chart markup is an analytical marking,
 *  not a trade, and is only included when explicitly selected. */
export type TradeTypeFilter = "ALL" | "REAL" | "BACKTEST" | "PAPER" | "CHART_MARKUP";

export const TRADE_TYPE_OPTIONS: { value: TradeTypeFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "REAL", label: TRADE_CATEGORY_LABELS.REAL },
  { value: "BACKTEST", label: TRADE_CATEGORY_LABELS.BACKTEST },
  { value: "PAPER", label: TRADE_CATEGORY_LABELS.PAPER },
  { value: "CHART_MARKUP", label: TRADE_CATEGORY_LABELS.CHART_MARKUP },
];

/** Backtest-session scope. "ALL" aggregates across sessions, "CURRENT" scopes
 *  to the active backtest, and any other value is a specific session id. */
export type SessionFilter = "ALL" | "CURRENT" | (string & {});

export interface TradeFilters {
  tradeType: TradeTypeFilter;
  session: SessionFilter;
}

export const DEFAULT_TRADE_FILTERS: TradeFilters = {
  tradeType: "ALL",
  session: "ALL",
};

export function includesTradeType(t: Pick<Trade, "category">, type: TradeTypeFilter): boolean {
  if (type === "ALL") return t.category !== "CHART_MARKUP";
  return t.category === type;
}

export function filterTrades(
  trades: Trade[],
  filters: TradeFilters,
  activeBacktestId: string | null | undefined
): Trade[] {
  return trades.filter((t) => {
    if (!includesTradeType(t, filters.tradeType)) return false;
    if (filters.session === "CURRENT") {
      if (!activeBacktestId || t.backtestId !== activeBacktestId) return false;
    } else if (filters.session !== "ALL") {
      if (t.backtestId !== filters.session) return false;
    }
    return true;
  });
}

export function tradeTypeLabel(type: TradeTypeFilter): string {
  const option = TRADE_TYPE_OPTIONS.find((o) => o.value === type);
  return option?.label ?? type;
}

export function sessionScopeLabel(
  session: SessionFilter,
  backtests: { id: string; name: string }[],
  activeBacktest: { id: string; name: string } | null | undefined
): string {
  if (session === "ALL") return "All Sessions";
  if (session === "CURRENT") return activeBacktest?.name ?? "Current Session";
  return backtests.find((b) => b.id === session)?.name ?? session;
}

export function describeTradeScope(
  filters: TradeFilters,
  backtests: { id: string; name: string }[],
  activeBacktest: { id: string; name: string } | null | undefined
): string {
  return `Trade Type: ${tradeTypeLabel(filters.tradeType)} · Session: ${sessionScopeLabel(
    filters.session,
    backtests,
    activeBacktest
  )}`;
}