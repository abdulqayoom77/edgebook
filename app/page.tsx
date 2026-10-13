import Link from "next/link";
import { buildDemoState } from "@/lib/demo";
import { computeEquityCurve, computeStats } from "@/lib/calculations/stats";
import { formatCurrency } from "@/lib/calculations/trade";
import { Sparkline } from "@/components/ui/Sparkline";

const FEATURES = [
  { icon: "◧", title: "Live performance dashboard", body: "Equity curve, drawdown, R-multiple distribution and a daily P&L heatmap, all from one calculation layer." },
  { icon: "▤", title: "Structured backtesting", body: "Log every setup with order blocks, liquidity events, confirmations and bias across gold, forex, crypto and indices." },
  { icon: "⌾", title: "Research engine", body: "Slice your edge by setup, session or emotion and see which conditions actually make money." },
  { icon: "◈", title: "Strategy templates", body: "Reusable playbooks with risk models, default confirmations and automatic setup grading." },
  { icon: "☰", title: "Daily journal", body: "Capture market conditions, lessons and rule adherence next to the trades they explain." },
  { icon: "◫", title: "Multi-account risk", body: "Fixed or percent risk per account, with daily loss limits and max-drawdown tracking." },
];

const TICKER = [
  { s: "XAUUSD", p: "3,412.80", c: "+0.84%" },
  { s: "NAS100", p: "21,386.5", c: "+0.41%" },
  { s: "EURUSD", p: "1.0864", c: "-0.12%" },
  { s: "BTCUSDT", p: "94,210.0", c: "+1.92%" },
  { s: "US30", p: "43,102.4", c: "+0.22%" },
  { s: "GBPUSD", p: "1.2931", c: "-0.30%" },
  { s: "XAGUSD", p: "38.74", c: "+1.15%" },
  { s: "ETHUSDT", p: "3,512.2", c: "+2.40%" },
];

const STACK = ["Next.js", "React 19", "TypeScript", "Tailwind CSS", "Zustand", "Recharts", "Neon Postgres", "Vitest"];

export default function Home() {
  const { trades } = buildDemoState();
  const stats = computeStats(trades);
  const curve = computeEquityCurve(trades, 10000);
  const spark = curve.map((p) => p.balance);

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="orb -left-24 top-24 h-72 w-72 bg-accent/25" />
      <div className="orb right-0 top-72 h-80 w-80 bg-gold/15" style={{ animationDelay: "-6s" }} />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-gold to-amber text-xs font-black text-black shadow-[0_0_18px_-2px_rgba(232,185,35,0.6)]">
            G
          </span>
          <span className="text-sm font-semibold tracking-tight">GOLD JOURNAL</span>
        </div>
        <Link
          href="/dashboard"
          className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:border-accent/60"
        >
          Open app →
        </Link>
      </header>

      <div className="relative mt-2 overflow-hidden border-y border-border bg-surface/60 py-2 backdrop-blur">
        <div className="marquee gap-10 font-mono-num text-xs">
          {[...TICKER, ...TICKER].map((t, i) => (
            <span key={i} className="flex items-center gap-2 pr-10">
              <span className="font-semibold">{t.s}</span>
              <span className="text-muted">{t.p}</span>
              <span className={t.c.startsWith("-") ? "text-red" : "text-green"}>{t.c}</span>
            </span>
          ))}
        </div>
      </div>

      <section className="relative mx-auto max-w-6xl px-5 pb-16 pt-10 md:pt-20 grid gap-12 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-[11px] text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-green" /> Multi-asset SMC trade journal
          </span>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
            Know your edge.
            <br />
            <span className="text-gradient">Trade it with proof.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted">
            A trade journal and backtesting workbench that turns every setup into structured data, then shows you
            exactly which conditions, sessions and habits make or lose you money.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-[0_0_30px_-6px_rgba(99,102,241,0.8)] transition hover:opacity-90"
            >
              View live demo
            </Link>
            <Link href="/research" className="rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-medium transition hover:border-accent/60">
              Explore research engine
            </Link>
          </div>
        </div>

        <div className="card-surface glow-green animate-fade-up rounded-2xl border border-border p-5" style={{ animationDelay: "120ms" }}>
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.08em] text-muted">
            <span>Equity · Jan–Sep 2025</span>
            <span>{stats.totalTrades} trades</span>
          </div>
          <div className="mt-2 font-mono-num text-3xl font-semibold text-green">{formatCurrency(stats.netPnl)}</div>
          <div className="mt-3">
            <Sparkline data={spark} height={120} draw />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-4 text-center">
            {[
              { l: "Win rate", v: `${stats.winRate.toFixed(1)}%` },
              { l: "Profit factor", v: stats.profitFactor.toFixed(2) },
              { l: "Avg R", v: `${stats.avgR >= 0 ? "+" : ""}${stats.avgR.toFixed(2)}R` },
            ].map((k) => (
              <div key={k.l}>
                <div className="font-mono-num text-lg font-semibold">{k.v}</div>
                <div className="text-[10px] uppercase tracking-wide text-muted">{k.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-16">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <div
              key={f.title}
              style={{ animationDelay: `${i * 60}ms` }}
              className="card-surface card-hover animate-fade-up rounded-xl border border-border p-5"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 text-accent">{f.icon}</div>
              <h3 className="mt-3 text-sm font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-16">
        <p className="text-center text-[11px] uppercase tracking-[0.12em] text-muted">Built with</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {STACK.map((s) => (
            <span key={s} className="rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted">
              {s}
            </span>
          ))}
        </div>
      </section>

      <footer className="border-t border-border py-6 text-center text-[11px] text-muted">
        Demo uses simulated trades for illustration only. Not financial advice.
      </footer>
    </div>
  );
}
