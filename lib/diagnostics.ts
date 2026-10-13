import type { PersistedJournalData } from "@/lib/store";
import type { Trade } from "@/types/trade";

export interface ConsistencyIssue {
  severity: "error" | "warning";
  scope: string;
  message: string;
}

export function issue(
  severity: ConsistencyIssue["severity"],
  scope: string,
  message: string
): ConsistencyIssue {
  return { severity, scope, message };
}

const EPSILON = 1e-6;

function dateTime(trade: Pick<Trade, "date" | "time">): number {
  return new Date(`${trade.date}T${trade.time || "00:00"}`).getTime();
}

/**
 * Cross-page consistency diagnostic.
 * Every page derives from the same persisted state, so any invariant broken
 * here will appear identically on Dashboard, Analytics, Research, etc.
 */
export function runConsistencyDiagnostics(data: PersistedJournalData): ConsistencyIssue[] {
  const issues: ConsistencyIssue[] = [];
  const {
    trades,
    backtests,
    strategies,
    instruments,
    accounts,
    journalEntries,
    customTags,
    favoriteInstruments,
    settings,
  } = data;

  const idOwner = new Map<string, string>();
  for (const [scope, coll] of [
    ["trades", trades],
    ["backtests", backtests],
    ["strategies", strategies],
    ["instruments", instruments],
    ["accounts", accounts],
    ["journalEntries", journalEntries],
    ["customTags", customTags],
  ] as const) {
    const seen = new Set<string>();
    for (const item of coll) {
      if (seen.has(item.id)) {
        issues.push(issue("error", scope, `Duplicate id "${item.id}" within ${scope}.`));
      }
      seen.add(item.id);
      if (idOwner.has(item.id)) {
        issues.push(
          issue(
            "error",
            scope,
            `Id "${item.id}" is shared with ${idOwner.get(item.id)} — ids must be unique app-wide.`
          )
        );
      }
      idOwner.set(item.id, scope);
    }
  }

  const backtestIds = new Set(backtests.map((b) => b.id));
  const accountIds = new Set(accounts.map((a) => a.id));
  const strategyIds = new Set(strategies.map((s) => s.id));
  const instrumentIds = new Set(instruments.map((i) => i.id));
  const instrumentSymbols = new Set(instruments.map((i) => i.symbol));

  for (const t of trades) {
    if (!backtestIds.has(t.backtestId)) {
      issues.push(issue("error", "trades", `Trade "${t.id}" references missing backtest "${t.backtestId}".`));
    }
    if (t.accountId != null && !accountIds.has(t.accountId)) {
      issues.push(issue("error", "trades", `Trade "${t.id}" references missing account "${t.accountId}".`));
    }
    if (t.strategyId != null && !strategyIds.has(t.strategyId)) {
      issues.push(issue("error", "trades", `Trade "${t.id}" references missing strategy "${t.strategyId}".`));
    }
    if (t.instrumentId != null && !instrumentIds.has(t.instrumentId)) {
      issues.push(issue("error", "trades", `Trade "${t.id}" references missing instrument "${t.instrumentId}".`));
    }

    const parsed = dateTime(t);
    if (Number.isNaN(parsed)) {
      issues.push(issue("warning", "trades", `Trade "${t.id}" has an unparseable date/time.`));
    }

    if (t.entry === t.stopLoss) {
      issues.push(issue("warning", "trades", `Trade "${t.id}" has entry equal to stop-loss (zero risk distance).`));
    }

    const okResult =
      (t.status === "TP" && t.result === "TP") ||
      (t.status === "SL" && t.result === "SL") ||
      (t.status === "BE" && t.result === "BE") ||
      (t.status !== "TP" && t.status !== "SL" && t.status !== "BE" && t.result === "Manual");
    if (!okResult) {
      issues.push(issue("error", "trades", `Trade "${t.id}" result/status mismatch: status=${t.status} result=${t.result}.`));
    }

    if (t.status === "TP" || t.status === "SL" || t.status === "BE") {
      const expected = t.rMultiple * t.riskAmount;
      if (Math.abs(t.pnl - expected) > EPSILON) {
        issues.push(
          issue(
            "error",
            "trades",
            `Trade "${t.id}" pnl ${t.pnl} does not match rMultiple(${t.rMultiple}) × riskAmount(${t.riskAmount}) = ${expected}.`
          )
        );
      }
    }

    if (t.isRealTrade !== (t.category === "REAL")) {
      issues.push(
        issue("error", "trades", `Trade "${t.id}" isRealTrade(${t.isRealTrade}) disagrees with category(${t.category}).`)
      );
    }
  }

  const tradeNumbers = new Map<string, Set<number>>();
  for (const t of trades) {
    const set = tradeNumbers.get(t.backtestId) ?? new Set<number>();
    if (set.has(t.tradeNumber)) {
      issues.push(
        issue("error", "trades", `Duplicate tradeNumber ${t.tradeNumber} in backtest "${t.backtestId}".`)
      );
    }
    set.add(t.tradeNumber);
    tradeNumbers.set(t.backtestId, set);
  }

  for (const b of backtests) {
    if (b.accountId != null && !accountIds.has(b.accountId)) {
      issues.push(issue("error", "backtests", `Backtest "${b.id}" references missing account "${b.accountId}".`));
    }
    if (b.strategyId != null && !strategyIds.has(b.strategyId)) {
      issues.push(issue("error", "backtests", `Backtest "${b.id}" references missing strategy "${b.strategyId}".`));
    }
    if (b.instrumentId != null && !instrumentIds.has(b.instrumentId)) {
      issues.push(issue("error", "backtests", `Backtest "${b.id}" references missing instrument "${b.instrumentId}".`));
    }
    if (Number.isNaN(new Date(b.startDate).getTime()) || Number.isNaN(new Date(b.endDate).getTime())) {
      issues.push(issue("warning", "backtests", `Backtest "${b.id}" has unparseable start/end dates.`));
    }
  }

  if (settings.activeBacktestId != null && !backtestIds.has(settings.activeBacktestId)) {
    issues.push(
      issue("error", "settings", `activeBacktestId "${settings.activeBacktestId}" does not exist in backtests.`)
    );
  }
  if (settings.defaultAccountId != null && !accountIds.has(settings.defaultAccountId)) {
    issues.push(
      issue("error", "settings", `defaultAccountId "${settings.defaultAccountId}" does not exist in accounts.`)
    );
  }

  for (const symbol of favoriteInstruments) {
    if (!instrumentSymbols.has(symbol)) {
      issues.push(issue("warning", "instruments", `Favorite symbol "${symbol}" no longer in instrument catalog.`));
    }
  }

  return issues;
}

/** Convenience: true when no error-severity issues exist. */
export function hasErrors(issues: ConsistencyIssue[]): boolean {
  return issues.some((i) => i.severity === "error");
}