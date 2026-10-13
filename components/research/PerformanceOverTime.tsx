"use client";

import { useMemo } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from "recharts";
import { rollingMetric, sortByDate } from "@/lib/research/engine";
import { Trade } from "@/types/trade";

function tooltipStyle() {
  return {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 6,
    fontSize: 12,
  } as const;
}

export function CumulativeRChart({ trades }: { trades: Trade[] }) {
  const data = useMemo(() => {
    const sorted = sortByDate(trades);
    return sorted.reduce<{ index: number; date: string; cumulativeR: number; r: number }[]>(
      (acc, t) => {
        const prev = acc.length ? acc[acc.length - 1].cumulativeR : 0;
        const cum = prev + t.rMultiple;
        acc.push({ index: acc.length + 1, date: t.date, cumulativeR: parseFloat(cum.toFixed(2)), r: t.rMultiple });
        return acc;
      },
      []
    );
  }, [trades]);

  if (data.length === 0) {
    return <div className="text-muted text-sm py-10 text-center">No trades in this scope.</div>;
  }

  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="index" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
        <YAxis tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} width={40} tickFormatter={(v) => `${v}R`} />
        <ReferenceLine y={0} stroke="var(--border)" />
        <Tooltip
          contentStyle={tooltipStyle()}
          labelFormatter={(_, payload) => payload?.[0]?.payload?.date ?? ""}
          formatter={(value) => [`${Number(value) >= 0 ? "+" : ""}${Number(value).toFixed(2)}R`, "Cumulative R"]}
        />
        <Line type="monotone" dataKey="cumulativeR" stroke="var(--accent)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function RollingChart({ trades, window = 20 }: { trades: Trade[]; window?: number }) {
  const expectancy = useMemo(() => rollingMetric(trades, window, "expectancy"), [trades, window]);
  const winRate = useMemo(() => rollingMetric(trades, window, "winRate"), [trades, window]);
  const combined = useMemo(() => {
    const map = new Map<number, { index: number; date: string; expectancy: number | null; winRate: number | null }>();
    for (const p of expectancy) map.set(p.index, { index: p.index, date: p.date, expectancy: p.value, winRate: null });
    for (const p of winRate) {
      const existing = map.get(p.index) ?? { index: p.index, date: p.date, expectancy: null, winRate: null };
      existing.winRate = p.value;
      map.set(p.index, existing);
    }
    return [...map.values()].sort((a, b) => a.index - b.index);
  }, [expectancy, winRate]);

  if (combined.length === 0) {
    return <div className="text-muted text-sm py-10 text-center">Not enough trades for rolling analysis.</div>;
  }

  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={combined} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="index" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
        <YAxis yAxisId="r" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} width={40} tickFormatter={(v) => `${v}R`} />
        <YAxis yAxisId="wr" orientation="right" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} width={36} tickFormatter={(v) => `${v}%`} />
        <ReferenceLine y={0} yAxisId="r" stroke="var(--border)" />
        <Tooltip
          contentStyle={tooltipStyle()}
          labelFormatter={(_, payload) => payload?.[0]?.payload?.date ?? ""}
          formatter={(value, name) => [
            `${name === "expectancy" ? (Number(value) >= 0 ? "+" : "") + Number(value).toFixed(2) + "R" : Number(value).toFixed(0) + "%"}`,
            name === "expectancy" ? `Rolling avg R (${window})` : `Rolling win rate (${window})`,
          ]}
        />
        <Line yAxisId="r" type="monotone" dataKey="expectancy" stroke="var(--accent)" strokeWidth={2} dot={false} />
        <Line yAxisId="wr" type="monotone" dataKey="winRate" stroke="var(--green)" strokeWidth={1.5} dot={false} strokeDasharray="4 3" />
      </LineChart>
    </ResponsiveContainer>
  );
}