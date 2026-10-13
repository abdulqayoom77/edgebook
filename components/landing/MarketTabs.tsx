"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Counter } from "@/components/landing/primitives";
import { Sparkline } from "@/components/ui/Sparkline";

export interface MarketInfo {
  id: string;
  name: string;
  icon: string;
  blurb: string;
  symbols: string[];
  /** Present only for markets that appear in the demo data. */
  data?: { trades: number; winRate: number; avgR: number; netPnl: number; spark: number[] };
}

export function MarketTabs({ markets }: { markets: MarketInfo[] }) {
  const [active, setActive] = useState(markets[0].id);
  const m = markets.find((x) => x.id === active) ?? markets[0];

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap justify-center gap-2">
        {markets.map((t) => (
          <button
            key={t.id}
            onClick={() => setActive(t.id)}
            className={`relative rounded-full px-4 py-2 text-xs font-medium transition-colors ${
              active === t.id ? "text-accent-foreground" : "text-muted hover:text-foreground"
            }`}
          >
            {active === t.id && (
              <motion.span
                layoutId="market-pill"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="absolute inset-0 rounded-full bg-accent shadow-[0_0_24px_-4px_rgba(99,102,241,0.9)]"
              />
            )}
            <span className="relative flex items-center gap-1.5">
              <span>{t.icon}</span>
              {t.name}
            </span>
          </button>
        ))}
      </div>

      <div className="card-surface relative mt-8 min-h-[280px] overflow-hidden rounded-3xl border border-border p-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={m.id}
            initial={{ opacity: 0, y: 18, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -12, filter: "blur(6px)" }}
            transition={{ duration: 0.35 }}
            className="grid gap-8 md:grid-cols-[1fr_1.1fr] md:items-center"
          >
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-accent/30 to-gold/25 text-lg font-bold">
                {m.icon}
              </div>
              <h3 className="mt-4 text-2xl font-semibold tracking-tight">{m.name}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">{m.blurb}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {m.symbols.map((s, i) => (
                  <motion.span
                    key={s}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 + i * 0.05 }}
                    className="font-mono-num rounded-md border border-border bg-surface-2 px-2.5 py-1 text-[11px]"
                  >
                    {s}
                  </motion.span>
                ))}
              </div>
            </div>

            {m.data ? (
              <div>
                <div className="text-[10px] uppercase tracking-[0.1em] text-muted">Demo performance</div>
                <div className={`mt-1 font-mono-num text-3xl font-semibold ${m.data.netPnl >= 0 ? "text-green" : "text-red"}`}>
                  <Counter to={Math.abs(m.data.netPnl)} prefix={m.data.netPnl >= 0 ? "+$" : "-$"} duration={1.2} />
                </div>
                <div className="mt-3">
                  <Sparkline data={m.data.spark} height={90} draw />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                  {[
                    { l: "Trades", n: m.data.trades, d: 0, s: "" },
                    { l: "Win rate", n: m.data.winRate, d: 1, s: "%" },
                    { l: "Avg R", n: m.data.avgR, d: 2, s: "R" },
                  ].map((k) => (
                    <div key={k.l} className="rounded-lg border border-border bg-surface-2/60 py-2">
                      <div className="font-mono-num text-sm font-semibold">
                        <Counter to={k.n} decimals={k.d} suffix={k.s} duration={1} />
                      </div>
                      <div className="text-[9px] uppercase tracking-wide text-muted">{k.l}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-border p-6 text-center">
                <div className="text-3xl">{m.icon}</div>
                <div className="mt-2 text-sm font-semibold">Fully supported</div>
                <p className="mt-1 text-[12px] text-muted">Add your own instruments with custom tick size, contract size and point value.</p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
