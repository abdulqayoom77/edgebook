"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { Counter, Magnetic } from "@/components/landing/primitives";
import { Sparkline } from "@/components/ui/Sparkline";

const WORDS = ["Gold", "Crypto", "Stocks", "Forex", "Indices"];

const CHIPS = [
  { t: "XAUUSD", d: "BUY", r: "+2.1R", good: true, cls: "left-[-8%] top-[-4%]", delay: 0 },
  { t: "BTCUSDT", d: "SELL", r: "+1.4R", good: true, cls: "right-[-7%] top-[-8%]", delay: 0.8 },
  { t: "NVDA", d: "BUY", r: "-1.0R", good: false, cls: "left-[-10%] bottom-[-3%]", delay: 1.6 },
  { t: "EURUSD", d: "BUY", r: "+1.8R", good: true, cls: "right-[-6%] bottom-[-7%]", delay: 2.4 },
];

interface HeroProps {
  netPnl: number;
  winRate: number;
  profitFactor: number;
  avgR: number;
  trades: number;
  spark: number[];
}

export function Hero({ netPnl, winRate, profitFactor, avgR, trades, spark }: HeroProps) {
  const [word, setWord] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setWord((w) => (w + 1) % WORDS.length), 2200);
    return () => clearInterval(id);
  }, []);

  // Cursor glow that trails the pointer across the hero.
  const sectionRef = useRef<HTMLElement>(null);
  const gx = useSpring(useMotionValue(-400), { stiffness: 90, damping: 22 });
  const gy = useSpring(useMotionValue(-400), { stiffness: 90, damping: 22 });

  // 3D tilt for the product mock.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [9, -9]), { stiffness: 140, damping: 16 });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-11, 11]), { stiffness: 140, damping: 16 });
  const mockRef = useRef<HTMLDivElement>(null);

  const headline = "Know your edge.".split(" ");

  return (
    <section
      ref={sectionRef}
      onMouseMove={(e) => {
        const r = sectionRef.current?.getBoundingClientRect();
        if (!r) return;
        gx.set(e.clientX - r.left - 250);
        gy.set(e.clientY - r.top - 250);
      }}
      className="relative overflow-hidden pt-28 md:pt-36"
    >
      {/* Backdrop: drifting grid + cursor glow */}
      <div className="hero-grid pointer-events-none absolute inset-0" />
      <motion.div
        style={{ x: gx, y: gy }}
        className="pointer-events-none absolute left-0 top-0 h-[500px] w-[500px] rounded-full bg-accent/20 blur-[110px]"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background to-transparent" />

      <div className="relative mx-auto grid max-w-6xl gap-16 px-5 pb-24 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <div>
          <motion.span
            initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-3 py-1 text-[11px] text-muted backdrop-blur"
          >
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-green" />
            </span>
            Live demo · 260 trades across 4 markets
          </motion.span>

          <h1 className="mt-6 text-5xl font-semibold leading-[1.08] tracking-tight md:text-7xl">
            <span className="flex flex-wrap items-baseline gap-x-4">
              <span className="relative inline-grid h-[1.2em] overflow-hidden align-bottom">
                {/* Invisible widest word keeps the layout from jumping. */}
                <span className="invisible col-start-1 row-start-1">Crypto</span>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={WORDS[word]}
                    initial={{ y: "100%", opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: "-100%", opacity: 0 }}
                    transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
                    className="text-gradient col-start-1 row-start-1"
                  >
                    {WORDS[word]}
                  </motion.span>
                </AnimatePresence>
              </span>
              <span>journal.</span>
            </span>
            <span className="block">
              {headline.map((w, i) => (
                <motion.span
                  key={w}
                  initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ duration: 0.7, delay: 0.35 + i * 0.12, ease: [0.2, 0.7, 0.2, 1] }}
                  className="mr-3 inline-block"
                >
                  {w}
                </motion.span>
              ))}
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.9 }}
            className="mt-6 max-w-xl text-lg leading-relaxed text-muted"
          >
            Edgebook turns every trade into structured data, then shows which markets, sessions and habits make or
            lose you money. One journal for stocks, crypto, forex, gold and indices.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 1.05 }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <Magnetic>
              <Link
                href="/dashboard"
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground shadow-[0_0_40px_-6px_rgba(99,102,241,0.9)]"
              >
                <span className="shine absolute inset-0" />
                <span className="relative">View live demo</span>
                <span className="relative transition-transform group-hover:translate-x-1">→</span>
              </Link>
            </Magnetic>
            <Magnetic>
              <a
                href="#live"
                className="inline-flex rounded-xl border border-border bg-surface/70 px-6 py-3 text-sm font-medium backdrop-blur transition hover:border-accent/60"
              >
                Watch it work
              </a>
            </Magnetic>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.4, duration: 0.8 }}
            className="mt-10 flex items-center gap-6 text-[11px] uppercase tracking-wider text-muted"
          >
            <span>No sign-up</span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>Runs in your browser</span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>Open source stack</span>
          </motion.div>
        </div>

        {/* Product mock with tilt + floating trade chips */}
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1, delay: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
          className="relative"
          style={{ perspective: 1200 }}
          onMouseMove={(e) => {
            const r = mockRef.current?.getBoundingClientRect();
            if (!r) return;
            mx.set((e.clientX - r.left) / r.width - 0.5);
            my.set((e.clientY - r.top) / r.height - 0.5);
          }}
          onMouseLeave={() => {
            mx.set(0);
            my.set(0);
          }}
        >
          <motion.div ref={mockRef} style={{ rotateX, rotateY, transformStyle: "preserve-3d" }} className="relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-accent/30 via-transparent to-gold/20 blur-2xl" />
            <div className="card-surface relative rounded-2xl border border-border p-5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]">
              <div className="flex items-center justify-between">
                <div className="flex gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-green/70" />
                </div>
                <span className="text-[10px] uppercase tracking-[0.1em] text-muted">Equity · Jan–Sep 2025</span>
              </div>
              <div className="mt-4 font-mono-num text-4xl font-semibold text-green">
                <Counter to={netPnl} prefix="+$" decimals={2} duration={2.2} />
              </div>
              <div className="mt-3">
                <Sparkline data={spark} height={130} draw />
              </div>
              <div className="mt-4 grid grid-cols-4 gap-3 border-t border-border pt-4 text-center">
                {[
                  { l: "Trades", n: trades, d: 0, s: "" },
                  { l: "Win rate", n: winRate, d: 1, s: "%" },
                  { l: "Profit factor", n: profitFactor, d: 2, s: "" },
                  { l: "Avg R", n: avgR, d: 2, s: "R" },
                ].map((k) => (
                  <div key={k.l}>
                    <div className="font-mono-num text-base font-semibold">
                      <Counter to={k.n} decimals={k.d} suffix={k.s} />
                    </div>
                    <div className="text-[9px] uppercase tracking-wide text-muted">{k.l}</div>
                  </div>
                ))}
              </div>
            </div>

            {CHIPS.map((c) => (
              <motion.div
                key={c.t}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1, y: [0, -10, 0] }}
                transition={{
                  opacity: { delay: 1.2 + c.delay * 0.3, duration: 0.5 },
                  scale: { delay: 1.2 + c.delay * 0.3, type: "spring", stiffness: 260, damping: 16 },
                  y: { delay: c.delay, duration: 4.5, repeat: Infinity, ease: "easeInOut" },
                }}
                style={{ translateZ: 60 }}
                className={`absolute hidden items-center gap-2 rounded-xl border border-border bg-surface-2/90 px-3 py-2 text-xs shadow-xl backdrop-blur lg:flex ${c.cls}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${c.good ? "bg-green" : "bg-red"}`} />
                <span className="font-semibold">{c.t}</span>
                <span className="text-muted">{c.d}</span>
                <span className={`font-mono-num font-semibold ${c.good ? "text-green" : "text-red"}`}>{c.r}</span>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
