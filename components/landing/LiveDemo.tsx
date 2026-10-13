"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export interface FeedTrade {
  symbol: string;
  direction: "BUY" | "SELL";
  status: "TP" | "SL" | "BE";
  r: number;
  pnl: number;
  setup: string;
}

const W = 520;
const H = 190;

/** Simulated trade stream that builds an equity curve in real time. */
export function LiveDemo({ feed, start = 10000 }: { feed: FeedTrade[]; start?: number }) {
  const [n, setN] = useState(1);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setN((v) => (v >= feed.length ? 1 : v + 1)), 1100);
    return () => clearInterval(id);
  }, [paused, feed.length]);

  const series = useMemo(() => {
    let b = start;
    return [start, ...feed.map((t) => (b += t.pnl))];
  }, [feed, start]);

  const min = Math.min(...series);
  const max = Math.max(...series);
  const x = (i: number) => (i / (series.length - 1)) * W;
  const y = (v: number) => H - 14 - ((v - min) / (max - min || 1)) * (H - 28);

  const visible = series.slice(0, n + 1);
  const line = visible.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(visible.length - 1).toFixed(1)},${H} L0,${H} Z`;
  const last = visible[visible.length - 1];
  const taken = feed.slice(0, n);
  const wins = taken.filter((t) => t.pnl > 0).length;
  const recent = taken.slice(-5).reverse();
  const totalR = taken.reduce((s, t) => s + t.r, 0);

  return (
    <div
      className="card-surface grid gap-0 overflow-hidden rounded-3xl border border-border lg:grid-cols-[1.4fr_1fr]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative border-b border-border p-6 lg:border-b-0 lg:border-r">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-[0.1em] text-muted">Account equity</div>
            <div className="mt-1 font-mono-num text-4xl font-semibold">
              ${last.toLocaleString("en-US", { maximumFractionDigits: 0 })}
            </div>
            <div className={`font-mono-num text-sm ${last >= start ? "text-green" : "text-red"}`}>
              {last >= start ? "+" : "-"}${Math.abs(last - start).toLocaleString("en-US", { maximumFractionDigits: 0 })} ·{" "}
              {totalR >= 0 ? "+" : ""}
              {totalR.toFixed(1)}R
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-border bg-surface-2 px-2.5 py-1 text-[10px] text-muted">
            <span className="relative flex h-1.5 w-1.5">
              <span className={`absolute inline-flex h-full w-full rounded-full bg-green opacity-75 ${paused ? "" : "animate-ping"}`} />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-green" />
            </span>
            {paused ? "Paused" : "Streaming"}
          </div>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 w-full" aria-hidden>
          <defs>
            <linearGradient id="live-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--green)" stopOpacity="0.35" />
              <stop offset="100%" stopColor="var(--green)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((g) => (
            <line key={g} x1="0" x2={W} y1={H * g} y2={H * g} stroke="var(--border)" strokeDasharray="3 5" />
          ))}
          <path d={area} fill="url(#live-fill)" />
          <path d={line} fill="none" stroke="var(--green)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          <motion.circle
            animate={{ cx: x(visible.length - 1), cy: y(last) }}
            transition={{ type: "spring", stiffness: 120, damping: 18 }}
            r="4.5"
            fill="var(--green)"
          />
          <motion.circle
            animate={{ cx: x(visible.length - 1), cy: y(last), r: [5, 16], opacity: [0.5, 0] }}
            transition={{ r: { repeat: Infinity, duration: 1.4 }, opacity: { repeat: Infinity, duration: 1.4 }, cx: { type: "spring" }, cy: { type: "spring" } }}
            fill="var(--green)"
          />
        </svg>

        <div className="mt-3 grid grid-cols-3 gap-3 text-center">
          {[
            { l: "Trades", v: String(taken.length) },
            { l: "Win rate", v: `${taken.length ? ((wins / taken.length) * 100).toFixed(0) : 0}%` },
            { l: "Net R", v: `${totalR >= 0 ? "+" : ""}${totalR.toFixed(1)}R` },
          ].map((k) => (
            <div key={k.l} className="rounded-lg border border-border bg-surface-2/60 py-2">
              <div className="font-mono-num text-sm font-semibold">{k.v}</div>
              <div className="text-[9px] uppercase tracking-wide text-muted">{k.l}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="p-6">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.1em] text-muted">
          <span>Trade feed</span>
          <span>Hover to pause</span>
        </div>
        <ul className="mt-4 flex flex-col gap-2">
          <AnimatePresence initial={false} mode="popLayout">
            {recent.map((t, i) => {
              const idx = taken.length - i;
              return (
                <motion.li
                  key={idx + t.symbol}
                  layout
                  initial={{ opacity: 0, x: 40, scale: 0.95 }}
                  animate={{ opacity: 1 - i * 0.14, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -30 }}
                  transition={{ type: "spring", stiffness: 300, damping: 26 }}
                  className="flex items-center justify-between rounded-xl border border-border bg-surface-2/70 px-3 py-2.5"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg text-[10px] font-bold ${
                        t.direction === "BUY" ? "bg-green/15 text-green" : "bg-red/15 text-red"
                      }`}
                    >
                      {t.direction === "BUY" ? "▲" : "▼"}
                    </span>
                    <div>
                      <div className="text-xs font-semibold">{t.symbol}</div>
                      <div className="text-[10px] text-muted">
                        {t.setup} · #{idx}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`font-mono-num text-xs font-semibold ${t.pnl > 0 ? "text-green" : t.pnl < 0 ? "text-red" : "text-muted"}`}>
                      {t.pnl > 0 ? "+" : ""}${t.pnl.toFixed(0)}
                    </div>
                    <div className="text-[10px] text-muted">{t.status}</div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </div>
    </div>
  );
}
