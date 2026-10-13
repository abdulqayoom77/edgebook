"use client";

import { useId } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DrawdownPoint } from "@/lib/calculations/showcase";

export function DrawdownChart({ data }: { data: DrawdownPoint[] }) {
  const id = useId().replace(/:/g, "");
  const step = Math.max(1, Math.ceil(data.length / 5));
  const ticks = data.filter((p) => p.index % step === 0).map((p) => p.index);
  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="var(--red)" stopOpacity={0.4} />
            <stop offset="100%" stopColor="var(--red)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis
          dataKey="index"
          type="number"
          domain={[0, Math.max(data.length - 1, 1)]}
          ticks={ticks}
          tickFormatter={(i) => (data[i]?.date === "Start" ? "Start" : (data[i]?.date ?? "").slice(5))}
          tick={{ fontSize: 10, fill: "var(--muted)" }}
          axisLine={{ stroke: "var(--border)" }}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 10, fill: "var(--muted)" }}
          axisLine={false}
          tickLine={false}
          width={44}
          tickFormatter={(v) => `${Number(v).toFixed(0)}%`}
        />
        <Tooltip
          contentStyle={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
          labelFormatter={(_, p) => `Trade ${p?.[0]?.payload?.index ?? ""} · ${p?.[0]?.payload?.date ?? ""}`}
          formatter={(v) => [`${Number(v).toFixed(2)}%`, "Drawdown"]}
        />
        <Area type="monotone" dataKey="drawdown" stroke="var(--red)" strokeWidth={1.5} fill={`url(#${id})`} dot={false} animationDuration={900} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
