"use client";

import { useMemo } from "react";
import { DayPnl, MonthPnl } from "@/lib/calculations/showcase";
import { formatCurrency } from "@/lib/calculations/trade";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function cellColor(pnl: number, max: number, floor = 0.25): string {
  if (pnl === 0) return "rgba(139,144,156,0.35)";
  const a = floor + (1 - floor) * Math.min(1, Math.abs(pnl) / max);
  return pnl > 0 ? `rgba(34,197,94,${a})` : `rgba(239,68,68,${a})`;
}

/** Monthly P&L tiles plus a GitHub-style daily heatmap. */
export function PnlCalendar({ days, months }: { days: DayPnl[]; months: MonthPnl[] }) {
  const { weeks, max } = useMemo(() => {
    if (days.length === 0) return { weeks: [] as (DayPnl | null)[][], max: 1 };
    const byDate = new Map(days.map((d) => [d.date, d]));
    const first = new Date(days[0].date + "T00:00:00Z");
    const last = new Date(days[days.length - 1].date + "T00:00:00Z");
    const cursor = new Date(first);
    cursor.setUTCDate(cursor.getUTCDate() - cursor.getUTCDay()); // start on Sunday
    const out: (DayPnl | null)[][] = [];
    while (cursor <= last) {
      const week: (DayPnl | null)[] = [];
      for (let i = 0; i < 7; i++) {
        const iso = cursor.toISOString().slice(0, 10);
        week.push(cursor < first ? null : (byDate.get(iso) ?? { date: iso, pnl: NaN, trades: 0 }));
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
      out.push(week);
    }
    return { weeks: out, max: Math.max(...days.map((d) => Math.abs(d.pnl)), 1) };
  }, [days]);

  const bestMonth = Math.max(...months.map((m) => Math.abs(m.pnl)), 1);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
        {months.map((m) => (
          <div
            key={m.month}
            className="rounded-lg border border-border px-2.5 py-2 flex flex-col gap-0.5"
            style={{ background: cellColor(m.pnl, bestMonth, 0.04).replace(/,[\d.]+\)$/, ",0.12)") }}
          >
            <span className="text-[10px] uppercase tracking-wide text-muted">{MONTHS[Number(m.month.slice(5)) - 1]}</span>
            <span className={`font-mono-num text-sm font-semibold ${m.pnl >= 0 ? "text-green" : "text-red"}`}>
              {formatCurrency(m.pnl)}
            </span>
            <span className="text-[10px] text-muted">{m.trades} trades</span>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto pb-1">
        <div className="flex gap-[3px] w-max">
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-[3px]">
              {week.map((d, di) =>
                d == null ? (
                  <div key={di} className="h-3 w-3" />
                ) : Number.isNaN(d.pnl) ? (
                  <div key={di} className="h-3 w-3 rounded-[3px] bg-surface-2" />
                ) : (
                  <div
                    key={di}
                    title={`${d.date}: ${formatCurrency(d.pnl)} (${d.trades} trades)`}
                    className="h-3 w-3 rounded-[3px]"
                    style={{ background: cellColor(d.pnl, max) }}
                  />
                ),
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
