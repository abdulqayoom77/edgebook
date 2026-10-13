"use client";

import { useJournalStore } from "@/lib/store";
import { useUIStore } from "@/lib/store/ui";
import { Segmented } from "@/components/ui/Segmented";
import { Card, CardContent } from "@/components/ui/Card";
import {
  describeTradeScope,
  TradeTypeFilter,
  TRADE_TYPE_OPTIONS,
} from "@/lib/tradeFilters";

const SELECT_CLASS =
  "h-7 px-2 rounded-md bg-surface-2 border border-border text-xs text-foreground font-mono-num focus:outline-none focus:ring-1 focus:ring-accent";

export function TradeFilterBar() {
  const filters = useUIStore((s) => s.tradeFilters);
  const setFilters = useUIStore((s) => s.setTradeFilters);
  const backtests = useJournalStore((s) => s.backtests);
  const settings = useJournalStore((s) => s.settings);

  const activeBacktest =
    backtests.find((b) => b.id === settings.activeBacktestId) ?? backtests[0];

  function setTradeType(value: TradeTypeFilter) {
    setFilters({ ...filters, tradeType: value });
  }

  function setSession(value: string) {
    setFilters({ ...filters, session: value });
  }

  const sessionValue =
    filters.session === "CURRENT" || filters.session === "ALL"
      ? filters.session
      : backtests.some((b) => b.id === filters.session)
      ? filters.session
      : "ALL";

  return (
    <Card>
      <CardContent>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs font-medium text-muted md:w-24">Trade Type</span>
            <Segmented
              options={TRADE_TYPE_OPTIONS}
              value={filters.tradeType}
              onChange={setTradeType}
            />
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs font-medium text-muted md:w-24">Backtest Session</span>
            <select className={SELECT_CLASS} value={sessionValue} onChange={(e) => setSession(e.target.value)}>
              <option value="ALL">All Sessions</option>
              {backtests.length > 0 && <option value="CURRENT">Current Session</option>}
              {backtests.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-3 text-[11px] text-muted">
          Scope: {describeTradeScope(filters, backtests, activeBacktest)}
        </div>
      </CardContent>
    </Card>
  );
}