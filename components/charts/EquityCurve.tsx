"use client";

import { useId } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EquityPoint } from "@/lib/calculations/stats";
import { formatCurrency } from "@/lib/calculations/trade";

function formatTick(v: number): string {
  return Math.abs(v) >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${v.toFixed(0)}`;
}

export function EquityCurve({
  points,
  fullPoints,
  animate = true,
}: {
  points: EquityPoint[];
  /** During replay, the complete series so axes stay fixed while `points` grows. */
  fullPoints?: EquityPoint[];
  animate?: boolean;
}) {
  const ref = fullPoints ?? points;
  const gradientId = useId().replace(/:/g, "");
  const startBalance = points[0]?.balance ?? 0;
  const endBalance = points[points.length - 1]?.balance ?? 0;
  const color = endBalance >= startBalance ? "var(--green)" : "var(--red)";

  const balances = ref.map((p) => p.balance);
  const min = Math.min(...balances, startBalance);
  const max = Math.max(...balances, startBalance);
  const pad = Math.max((max - min) * 0.15, 25);
  const domain: [number, number] = [Math.floor(min - pad), Math.ceil(max + pad)];

  // Label roughly 6 evenly spaced trades by their date.
  const step = Math.max(1, Math.ceil(ref.length / 6));
  const ticks = ref.filter((p) => p.index % step === 0).map((p) => p.index);

  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis
          dataKey="index"
          type="number"
          domain={[0, Math.max(ref.length - 1, 1)]}
          ticks={ticks}
          tickFormatter={(i) => {
            const d = ref[i]?.date;
            return !d || d === "Start" ? "Start" : d.slice(5);
          }}
          tick={{ fontSize: 10, fill: "var(--muted)" }}
          axisLine={{ stroke: "var(--border)" }}
          tickLine={false}
        />
        <YAxis
          domain={domain}
          tick={{ fontSize: 10, fill: "var(--muted)" }}
          axisLine={false}
          tickLine={false}
          width={56}
          tickFormatter={formatTick}
        />
        <ReferenceLine y={startBalance} stroke="var(--muted)" strokeDasharray="4 4" strokeOpacity={0.5} />
        <Tooltip
          cursor={{ stroke: "var(--muted)", strokeDasharray: "3 3" }}
          contentStyle={{
            background: "var(--surface-2)",
            border: "1px solid var(--border)",
            borderRadius: 8,
            fontSize: 12,
          }}
          labelFormatter={(_, payload) => {
            const p = payload?.[0]?.payload as EquityPoint | undefined;
            return p ? `Trade ${p.index} · ${p.date}` : "";
          }}
          formatter={(value) => [formatCurrency(Number(value) - startBalance) + " from start", "P&L"]}
        />
        <Area
          type="monotone"
          dataKey="balance"
          stroke={color}
          strokeWidth={2}
          fill={`url(#${gradientId})`}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0, fill: color }}
          animationDuration={900}
          isAnimationActive={animate}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
