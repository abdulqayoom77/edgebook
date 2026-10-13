"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Chip } from "@/components/ui/Chip";
import { Card, CardContent } from "@/components/ui/Card";
import { TradeTable } from "@/components/trades/TradeTable";
import { TradeDetail } from "@/components/trades/TradeDetail";
import { useJournalStore } from "@/lib/store";
import { useUIStore } from "@/lib/store/ui";
import { Trade } from "@/types/trade";
import { downloadCsv } from "@/lib/storage/local";

const ALL_COLUMNS = [
  "date",
  "tradeNumber",
  "instrument",
  "direction",
  "session",
  "entry",
  "stopLoss",
  "takeProfit",
  "rr",
  "result",
  "pnl",
  "r",
  "setup",
  "quality",
];

type ResultFilter = "All" | "TP" | "SL" | "BE" | "Manual";
type DirectionFilter = "All" | "BUY" | "SELL";
type ValidityFilter = "All" | "Real" | "Backtest" | "Paper" | "Chart markup";

export default function TradesPage() {
  const trades = useJournalStore((s) => s.trades);
  const openAddTrade = useUIStore((s) => s.openAddTrade);

  const [search, setSearch] = useState("");
  const [resultFilter, setResultFilter] = useState<ResultFilter>("All");
  const [directionFilter, setDirectionFilter] = useState<DirectionFilter>("All");
  const [validityFilter, setValidityFilter] = useState<ValidityFilter>("All");
  const [hiddenCols, setHiddenCols] = useState<string[]>([]);
  const [selected, setSelected] = useState<Trade | null>(null);

  const filtered = useMemo(() => {
    return trades
      .filter((t) => resultFilter === "All" || t.result === resultFilter)
      .filter((t) => directionFilter === "All" || t.direction === directionFilter)
      .filter((t) => {
        if (validityFilter === "All") return true;
        if (validityFilter === "Real") return t.category === "REAL";
        if (validityFilter === "Backtest") return t.category === "BACKTEST";
        if (validityFilter === "Paper") return t.category === "PAPER";
        return t.category === "CHART_MARKUP";
      })
      .filter((t) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          t.symbol.toLowerCase().includes(q) ||
          t.session.toLowerCase().includes(q) ||
          t.notes.toLowerCase().includes(q) ||
          [...t.orderBlocks, ...t.confirmations, ...t.liquidityEvents, ...t.setupTags, ...t.customTags].some((tag) => tag.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => new Date(b.date + "T" + b.time).getTime() - new Date(a.date + "T" + a.time).getTime());
  }, [trades, resultFilter, directionFilter, validityFilter, search]);

  const visibleColumns = ALL_COLUMNS.filter((c) => !hiddenCols.includes(c));

  function toggleColumn(col: string) {
    setHiddenCols((prev) => (prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]));
  }

  function exportCsv() {
    downloadCsv(
      "trades.csv",
      filtered.map((t) => ({
        date: t.date,
        time: t.time,
        symbol: t.symbol,
        direction: t.direction,
        session: t.session,
        entry: t.entry,
        stopLoss: t.stopLoss,
        takeProfit: t.takeProfit,
        status: t.status,
        result: t.result,
        pnl: t.pnl,
        rMultiple: t.rMultiple,
        category: t.category,
      }))
    );
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Trades"
        subtitle={`${filtered.length} of ${trades.length} trades`}
        actions={
          <>
            <Button variant="outline" onClick={exportCsv}>Export CSV</Button>
            <Button variant="primary" onClick={openAddTrade}>+ Add Trade</Button>
          </>
        }
      />
      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Input placeholder="Search trades…" value={search} onChange={(e) => setSearch(e.target.value)} className="w-56" />
          <div className="flex gap-1.5">
            {(["All", "TP", "SL", "BE", "Manual"] as ResultFilter[]).map((r) => (
              <Chip key={r} active={resultFilter === r} onClick={() => setResultFilter(r)}>{r}</Chip>
            ))}
          </div>
          <div className="flex gap-1.5">
            {(["All", "BUY", "SELL"] as DirectionFilter[]).map((d) => (
              <Chip key={d} active={directionFilter === d} onClick={() => setDirectionFilter(d)}>{d}</Chip>
            ))}
          </div>
          <div className="flex gap-1.5">
            {(["All", "Real", "Backtest", "Paper", "Chart markup"] as ValidityFilter[]).map((v) => (
              <Chip key={v} active={validityFilter === v} onClick={() => setValidityFilter(v)}>{v}</Chip>
            ))}
          </div>
        </div>

        <details className="text-xs">
          <summary className="cursor-pointer text-muted select-none">Toggle columns</summary>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {ALL_COLUMNS.map((c) => (
              <Chip key={c} active={!hiddenCols.includes(c)} onClick={() => toggleColumn(c)}>{c}</Chip>
            ))}
          </div>
        </details>

        <Card>
          <CardContent className="p-0">
            <TradeTable trades={filtered} onSelect={setSelected} columns={visibleColumns} />
          </CardContent>
        </Card>
      </div>
      <TradeDetail trade={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
