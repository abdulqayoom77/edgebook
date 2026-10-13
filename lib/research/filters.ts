import { ASSET_CLASSES } from "@/types/instrument";
import { Direction, EntryQuality, ExecutionQuality, Session, Trade, TRADE_CATEGORIES } from "@/types/trade";
import { ResearchFilter } from "./types";

export const SESSIONS: Session[] = ["Asia", "London", "New York", "London/NY Overlap", "Other"];
export const DIRECTIONS: Direction[] = ["BUY", "SELL"];
export const ENTRY_QUALITIES: EntryQuality[] = ["A+", "A", "B", "C", "Invalid"];
export const EXECUTION_QUALITIES: ExecutionQuality[] = ["Perfect", "Good", "Average", "Poor"];

export function emptyFilter(): ResearchFilter {
  return {
    dateFrom: "",
    dateTo: "",
    symbols: [],
    assetClasses: [],
    strategyIds: [],
    directions: [],
    sessions: [],
    executionTimeframes: [],
    categories: [],
    entryQualities: [],
    executionQualities: [],
  };
}

export function availableTimeframes(trades: Trade[]): string[] {
  return [...new Set(trades.map((t) => t.executionTimeframe).filter((x): x is string => !!x))].sort();
}

export function filterTrades(trades: Trade[], filter: ResearchFilter): Trade[] {
  return trades.filter((t) => {
    if (t.status === "Cancelled") return false;
    if (filter.dateFrom && t.date < filter.dateFrom) return false;
    if (filter.dateTo && t.date > filter.dateTo) return false;
    if (filter.symbols.length && !filter.symbols.includes(t.symbol)) return false;
    if (filter.assetClasses.length && !filter.assetClasses.includes(t.assetClass)) return false;
    if (filter.strategyIds.length && !(t.strategyId && filter.strategyIds.includes(t.strategyId))) return false;
    if (filter.directions.length && !filter.directions.includes(t.direction)) return false;
    if (filter.sessions.length && !filter.sessions.includes(t.session)) return false;
    if (filter.executionTimeframes.length && !(t.executionTimeframe && filter.executionTimeframes.includes(t.executionTimeframe))) return false;
    if (filter.categories.length && !filter.categories.includes(t.category)) return false;
    if (filter.entryQualities.length && !filter.entryQualities.includes(t.entryQuality)) return false;
    if (filter.executionQualities.length && !(t.executionQuality && filter.executionQualities.includes(t.executionQuality))) return false;
    return true;
  });
}

export function activeFilterCount(filter: ResearchFilter): number {
  let count = 0;
  if (filter.dateFrom) count++;
  if (filter.dateTo) count++;
  for (const key of [
    "symbols",
    "assetClasses",
    "strategyIds",
    "directions",
    "sessions",
    "executionTimeframes",
    "categories",
    "entryQualities",
    "executionQualities",
  ] as const) {
    if (filter[key].length) count++;
  }
  return count;
}

export const ASSET_CLASS_OPTIONS = ASSET_CLASSES;
export const CATEGORY_OPTIONS = TRADE_CATEGORIES;

export function describeFilter(filter: ResearchFilter): string {
  const parts: string[] = [];
  if (filter.dateFrom || filter.dateTo) {
    parts.push(`${filter.dateFrom || "…"} → ${filter.dateTo || "…"}`);
  }
  if (filter.symbols.length) parts.push(filter.symbols.join(", "));
  if (filter.assetClasses.length) parts.push(filter.assetClasses.join("/"));
  if (filter.strategyIds.length) parts.push(`${filter.strategyIds.length} strategy`);
  if (filter.directions.length) parts.push(filter.directions.join("/"));
  if (filter.sessions.length) parts.push(filter.sessions.join("/"));
  if (filter.executionTimeframes.length) parts.push(filter.executionTimeframes.join("/"));
  if (filter.categories.length) parts.push(filter.categories.join("/"));
  if (filter.entryQualities.length) parts.push(`Setup ${filter.entryQualities.join("/")}`);
  if (filter.executionQualities.length) parts.push(`Exec ${filter.executionQualities.join("/")}`);
  return parts.length ? parts.join(" · ") : "All trades";
}