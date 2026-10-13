"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { Counter, Magnetic, Reveal, SpotlightCard } from "@/components/landing/primitives";

/* ───────────── Bento features ───────────── */

const BARS = [3, 5, 9, 14, 22, 30, 36, 28, 20, 13, 8, 5];

function BarsVisual() {
  return (
    <div className="mt-5 flex h-28 items-end gap-1.5">
      {BARS.map((h, i) => (
        <motion.div
          key={i}
          initial={{ height: 0 }}
          whileInView={{ height: `${(h / 36) * 100}%` }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: i * 0.05, ease: [0.2, 0.7, 0.2, 1] }}
          className={`flex-1 rounded-t ${i < 3 ? "bg-red/80" : "bg-green/80"}`}
        />
      ))}
    </div>
  );
}

function EdgeRows() {
  const rows = [
    { l: "FVG + Displacement", v: 82 },
    { l: "OB + CHoCH", v: 64 },
    { l: "Breaker + BOS", v: 41 },
    { l: "Judas Swing", v: 18 },
  ];
  return (
    <div className="mt-5 flex flex-col gap-3">
      {rows.map((r, i) => (
        <div key={r.l}>
          <div className="mb-1 flex justify-between text-[11px] text-muted">
            <span>{r.l}</span>
            <span className="font-mono-num">{r.v}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: `${r.v}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1, delay: 0.1 + i * 0.12, ease: [0.2, 0.7, 0.2, 1] }}
              className={`h-full rounded-full ${r.v > 50 ? "bg-gradient-to-r from-accent to-green" : "bg-gradient-to-r from-amber to-red"}`}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Checklist() {
  const items = ["HTF bias aligned", "Liquidity swept", "5M close above OB", "Risk ≤ 1%"];
  return (
    <ul className="mt-5 flex flex-col gap-2.5">
      {items.map((t, i) => (
        <motion.li
          key={t}
          initial={{ opacity: 0, x: -14 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.15 * i + 0.1 }}
          className="flex items-center gap-2.5 text-[12px]"
        >
          <motion.span
            initial={{ scale: 0 }}
            whileInView={{ scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.15 * i + 0.3, type: "spring", stiffness: 400, damping: 12 }}
            className="flex h-4 w-4 items-center justify-center rounded-full bg-green/20 text-[9px] text-green"
          >
            ✓
          </motion.span>
          {t}
        </motion.li>
      ))}
    </ul>
  );
}

function Ring() {
  const c = 2 * Math.PI * 34;
  return (
    <div className="mt-4 flex items-center gap-5">
      <svg viewBox="0 0 80 80" className="h-24 w-24 -rotate-90">
        <circle cx="40" cy="40" r="34" fill="none" stroke="var(--surface-2)" strokeWidth="8" />
        <motion.circle
          cx="40"
          cy="40"
          r="34"
          fill="none"
          stroke="var(--green)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          whileInView={{ strokeDashoffset: c * (1 - 0.74) }}
          viewport={{ once: true }}
          transition={{ duration: 1.4, ease: [0.2, 0.7, 0.2, 1] }}
        />
      </svg>
      <div>
        <div className="font-mono-num text-2xl font-semibold">
          <Counter to={74} suffix="%" />
        </div>
        <div className="text-[11px] text-muted">of daily loss limit still available</div>
      </div>
    </div>
  );
}

function JournalVisual() {
  const tags = ["Calm", "Followed rules", "Patient", "No FOMO"];
  return (
    <div className="mt-5 flex flex-wrap gap-2">
      {tags.map((t, i) => (
        <motion.span
          key={t}
          initial={{ opacity: 0, scale: 0.7 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 * i, type: "spring", stiffness: 300, damping: 15 }}
          className="rounded-full border border-border bg-surface-2 px-3 py-1 text-[11px]"
        >
          {t}
        </motion.span>
      ))}
    </div>
  );
}

const BENTO = [
  { span: "md:col-span-2", title: "Performance dashboard", body: "Equity curve, drawdown, R-multiples and a daily P&L heatmap, all from one calculation layer.", visual: <BarsVisual /> },
  { span: "", title: "Research engine", body: "Rank every setup by real edge.", visual: <EdgeRows /> },
  { span: "", title: "Strategy playbooks", body: "Checklists and risk rules, enforced.", visual: <Checklist /> },
  { span: "", title: "Multi-account risk", body: "Daily loss limits and drawdown guards.", visual: <Ring /> },
  { span: "", title: "Daily journal", body: "Capture the why next to every trade.", visual: <JournalVisual /> },
];

export function Bento() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {BENTO.map((b, i) => (
        <Reveal key={b.title} delay={i * 0.07} className={b.span}>
          <SpotlightCard className="h-full p-6">
            <h3 className="text-base font-semibold">{b.title}</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{b.body}</p>
            {b.visual}
          </SpotlightCard>
        </Reveal>
      ))}
    </div>
  );
}

/* ───────────── Heatmap + insights ───────────── */

export function Heatmap({ days }: { days: { pnl: number; a: number }[] }) {
  return (
    <div className="mt-5 grid grid-flow-col grid-rows-7 gap-1">
      {Array.from({ length: 84 }).map((_, i) => {
        const d = days[i];
        return (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0.3 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            whileHover={{ scale: 1.5, zIndex: 5 }}
            transition={{ delay: i * 0.008, type: "spring", stiffness: 300, damping: 18 }}
            className="aspect-square rounded-[3px]"
            style={{ background: d ? (d.pnl >= 0 ? `rgba(34,197,94,${d.a})` : `rgba(239,68,68,${d.a})`) : "var(--surface-2)" }}
          />
        );
      })}
    </div>
  );
}

export interface InsightView {
  tone: "positive" | "negative" | "neutral";
  title: string;
  detail: string;
}

export function InsightList({ insights }: { insights: InsightView[] }) {
  return (
    <div className="mt-5 flex flex-col gap-3">
      {insights.map((i, n) => (
        <motion.div
          key={i.title}
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ delay: n * 0.15, duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }}
          whileHover={{ x: 4 }}
          className="flex gap-3 rounded-xl border border-border bg-surface-2/60 p-3"
        >
          <span
            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
              i.tone === "positive" ? "bg-green shadow-[0_0_10px_rgba(34,197,94,0.9)]" : i.tone === "negative" ? "bg-red shadow-[0_0_10px_rgba(239,68,68,0.9)]" : "bg-accent shadow-[0_0_10px_rgba(99,102,241,0.9)]"
            }`}
          />
          <div>
            <div className="text-sm font-semibold">{i.title}</div>
            <div className="mt-0.5 text-[12px] leading-relaxed text-muted">{i.detail}</div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/* ───────────── How it works: scroll-drawn timeline ───────────── */

export function Steps({ steps }: { steps: { n: string; title: string; body: string }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 55%"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 90, damping: 22 });

  return (
    <div ref={ref} className="relative mx-auto max-w-3xl">
      <div className="absolute bottom-0 left-[19px] top-0 w-px bg-border md:left-1/2" />
      <motion.div
        style={{ scaleY }}
        className="absolute bottom-0 left-[19px] top-0 w-px origin-top bg-gradient-to-b from-accent via-gold to-green md:left-1/2"
      />
      <div className="flex flex-col gap-14">
        {steps.map((s, i) => (
          <motion.div
            key={s.n}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-120px" }}
            transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
            className={`relative flex items-start gap-6 pl-0 md:w-1/2 ${i % 2 ? "md:ml-auto md:pl-10" : "md:pr-10 md:text-right md:flex-row-reverse"}`}
          >
            <span
              className={`absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border border-accent/50 bg-background font-mono-num text-xs font-bold text-accent shadow-[0_0_20px_-2px_rgba(99,102,241,0.7)] ${
                i % 2 ? "md:-left-5" : "md:left-auto md:-right-5"
              }`}
            >
              {s.n}
            </span>
            <div className="ml-14 md:ml-0">
              <h3 className="text-xl font-semibold tracking-tight">{s.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">{s.body}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ───────────── Numbers ───────────── */

export function NumbersBand({ items }: { items: { to: number; suffix?: string; label: string }[] }) {
  return (
    <div className="card-surface grid grid-cols-2 gap-y-8 rounded-3xl border border-border px-6 py-10 text-center md:grid-cols-4">
      {items.map((n, i) => (
        <Reveal key={n.label} delay={i * 0.08} className="md:border-l md:border-border md:first:border-l-0">
          <div className="text-gradient font-mono-num text-5xl font-bold">
            <Counter to={n.to} suffix={n.suffix} />
          </div>
          <div className="mt-1 text-[11px] uppercase tracking-wide text-muted">{n.label}</div>
        </Reveal>
      ))}
    </div>
  );
}

/* ───────────── FAQ ───────────── */

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-2">
      {items.map((f, i) => {
        const isOpen = open === i;
        return (
          <Reveal key={f.q} delay={i * 0.06}>
            <div className={`card-surface overflow-hidden rounded-xl border transition-colors ${isOpen ? "border-accent/50" : "border-border"}`}>
              <button onClick={() => setOpen(isOpen ? null : i)} className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold">
                {f.q}
                <motion.span animate={{ rotate: isOpen ? 45 : 0 }} className="text-lg text-accent">
                  +
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
                  >
                    <p className="px-5 pb-4 text-[13px] leading-relaxed text-muted">{f.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Reveal>
        );
      })}
    </div>
  );
}

/* ───────────── Final CTA ───────────── */

export function FinalCta({ stack }: { stack: string[] }) {
  return (
    <Reveal>
      <div className="spin-border relative rounded-[28px] p-px">
        <div className="relative overflow-hidden rounded-[27px] bg-background px-6 py-20 text-center">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-accent/20 via-transparent to-gold/15" />
          {Array.from({ length: 14 }).map((_, i) => (
            <motion.span
              key={i}
              className="absolute h-1 w-1 rounded-full bg-gold/70"
              style={{ left: `${(i * 73) % 100}%`, top: `${(i * 41) % 100}%` }}
              animate={{ y: [0, -24, 0], opacity: [0.2, 0.9, 0.2] }}
              transition={{ duration: 3 + (i % 4), repeat: Infinity, delay: i * 0.3, ease: "easeInOut" }}
            />
          ))}
          <h2 className="relative text-4xl font-semibold tracking-tight md:text-6xl">
            Stop guessing.
            <br />
            <span className="text-gradient">Start measuring.</span>
          </h2>
          <p className="relative mx-auto mt-5 max-w-xl text-[15px] text-muted">
            Open the live demo and explore 260 trades across four markets. No sign-up, no setup.
          </p>
          <div className="relative mt-9">
            <Magnetic>
              <Link
                href="/dashboard"
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-accent px-8 py-3.5 text-sm font-semibold text-accent-foreground shadow-[0_0_50px_-6px_rgba(99,102,241,0.95)]"
              >
                <span className="shine absolute inset-0" />
                <span className="relative">Launch the demo</span>
                <span className="relative transition-transform group-hover:translate-x-1">→</span>
              </Link>
            </Magnetic>
          </div>
          <div className="relative mt-12 flex flex-wrap justify-center gap-2">
            {stack.map((s, i) => (
              <motion.span
                key={s}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 + i * 0.05 }}
                whileHover={{ y: -3, borderColor: "rgba(99,102,241,0.7)" }}
                className="rounded-full border border-border bg-surface/80 px-3 py-1 text-xs text-muted"
              >
                {s}
              </motion.span>
            ))}
          </div>
        </div>
      </div>
    </Reveal>
  );
}
