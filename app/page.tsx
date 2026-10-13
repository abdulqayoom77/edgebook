import Link from "next/link";
import { buildDemoState } from "@/lib/demo";
import { computeEquityCurve, computeStats } from "@/lib/calculations/stats";
import { computeDailyPnl } from "@/lib/calculations/showcase";
import { computeInsights } from "@/lib/calculations/insights";
import { formatCurrency } from "@/lib/calculations/trade";
import { Sparkline } from "@/components/ui/Sparkline";

const ASSETS = [
  { icon: "Au", name: "Gold & metals", sample: "XAUUSD · XAGUSD", body: "Pip conventions you define, session-aware stats and SMC tagging built for gold." },
  { icon: "€$", name: "Forex", sample: "EURUSD · GBPUSD · USDJPY", body: "Pip-accurate distances, per-pair position sizing and session breakdowns." },
  { icon: "₿", name: "Crypto", sample: "BTCUSDT · ETHUSDT · SOLUSDT", body: "24/7 markets, USDT accounts and weekend-versus-weekday performance." },
  { icon: "▲", name: "Stocks & ETFs", sample: "AAPL · NVDA · SPY", body: "Journal swing trades and day trades with share-based risk and earnings tags." },
  { icon: "≋", name: "Indices", sample: "NAS100 · US30 · SPX500", body: "Point-based stops, cash-open setups and index-specific session analysis." },
  { icon: "⛁", name: "Futures & more", sample: "ES · NQ · CL · custom", body: "Add any instrument with your own tick size, contract size and point value." },
];

const FEATURES = [
  { icon: "◧", title: "Performance dashboard", body: "Equity curve, drawdown, R-multiple distribution and a daily P&L heatmap, all driven by one calculation layer." },
  { icon: "▤", title: "Structured backtesting", body: "Log every setup with order blocks, liquidity events, confirmations and bias, then compare sessions side by side." },
  { icon: "⌾", title: "Research engine", body: "Slice your edge by setup, session, weekday or emotion and see exactly which conditions make money." },
  { icon: "✦", title: "Auto edge insights", body: "Plain-language findings such as your strongest session or the setup dragging results, updated as you trade." },
  { icon: "◈", title: "Strategy playbooks", body: "Reusable templates with risk models, default confirmations and automatic setup grading." },
  { icon: "☰", title: "Daily journal", body: "Record market conditions, mistakes and lessons next to the trades they explain." },
];

const STEPS = [
  { n: "01", title: "Log the trade", body: "Pick any instrument, enter your levels and tag the setup. Risk, R-multiple and P&L are calculated for you." },
  { n: "02", title: "See the patterns", body: "Dashboards and the research engine surface what works: sessions, setups, emotions and time of day." },
  { n: "03", title: "Sharpen your edge", body: "Drop what loses, size up what wins, and replay your equity curve to review how you actually traded." },
];

const FAQ = [
  { q: "Is it only for gold?", a: "No. It started as a gold journal, but any instrument works: forex, crypto, stocks, indices and futures. You define pip, point and contract conventions per instrument." },
  { q: "Can I use it for backtesting and live trades?", a: "Yes. Every entry is categorised as real, backtest, paper or chart markup, and you can filter any page by category or session." },
  { q: "Where is my data stored?", a: "Locally in your browser, with optional sync to a Postgres database so your journal follows you across devices." },
  { q: "Is this demo using real trades?", a: "No. The demo loads 260 simulated trades so you can explore every feature. Changes reset when you refresh." },
];

const STACK = ["Next.js", "React 19", "TypeScript", "Tailwind CSS", "Zustand", "Recharts", "Neon Postgres", "Vitest"];

const TICKER = [
  { s: "XAUUSD", p: "3,412.80", c: "+0.84%" },
  { s: "NAS100", p: "21,386.5", c: "+0.41%" },
  { s: "EURUSD", p: "1.0864", c: "-0.12%" },
  { s: "BTCUSDT", p: "94,210.0", c: "+1.92%" },
  { s: "AAPL", p: "231.40", c: "+0.63%" },
  { s: "GBPUSD", p: "1.2931", c: "-0.30%" },
  { s: "NVDA", p: "142.18", c: "+1.47%" },
  { s: "ETHUSDT", p: "3,512.2", c: "+2.40%" },
];

function Section({ eyebrow, title, sub, children }: { eyebrow: string; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="relative mx-auto max-w-6xl px-5 py-16 md:py-24">
      <div className="mx-auto max-w-2xl text-center">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">{eyebrow}</span>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">{title}</h2>
        {sub && <p className="mt-3 text-[15px] leading-relaxed text-muted">{sub}</p>}
      </div>
      <div className="mt-12">{children}</div>
    </section>
  );
}

export default function Home() {
  const { trades } = buildDemoState();
  const stats = computeStats(trades);
  const curve = computeEquityCurve(trades, 10000);
  const spark = curve.map((p) => p.balance);
  const insights = computeInsights(trades).slice(0, 3);
  const days = computeDailyPnl(trades).slice(-84);
  const maxDay = Math.max(...days.map((d) => Math.abs(d.pnl)), 1);
  const symbols = new Set(trades.map((t) => t.symbol)).size;

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="orb -left-24 top-24 h-72 w-72 bg-accent/25" />
      <div className="orb right-0 top-72 h-80 w-80 bg-gold/15" style={{ animationDelay: "-6s" }} />

      {/* 1 · Nav + hero */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-accent to-gold text-xs font-black text-black shadow-[0_0_18px_-2px_rgba(99,102,241,0.7)]">
            E
          </span>
          <span className="text-sm font-semibold tracking-tight">EDGEBOOK</span>
        </div>
        <nav className="hidden items-center gap-6 text-xs text-muted md:flex">
          <a href="#markets" className="hover:text-foreground">Markets</a>
          <a href="#features" className="hover:text-foreground">Features</a>
          <a href="#how" className="hover:text-foreground">How it works</a>
          <a href="#faq" className="hover:text-foreground">FAQ</a>
        </nav>
        <Link href="/dashboard" className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:border-accent/60">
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

      <section className="relative mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-12 md:pt-20 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-[11px] text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-green" /> Journal any market · stocks, crypto, forex, gold
          </span>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
            Know your edge.
            <br />
            <span className="text-gradient">Trade it with proof.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted">
            Edgebook is the trading journal and backtesting workbench that turns every setup into structured data,
            then shows you which markets, sessions and habits make or lose you money.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-[0_0_30px_-6px_rgba(99,102,241,0.8)] transition hover:opacity-90"
            >
              View live demo
            </Link>
            <a href="#features" className="rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-medium transition hover:border-accent/60">
              See what it does
            </a>
          </div>
        </div>

        <div className="card-surface glow-green animate-fade-up rounded-2xl border border-border p-5" style={{ animationDelay: "120ms" }}>
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.08em] text-muted">
            <span>Equity · Jan–Sep 2025</span>
            <span>{stats.totalTrades} trades · {symbols} markets</span>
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

      {/* 2 · Markets */}
      <div id="markets" className="scroll-mt-4">
        <Section
          eyebrow="Every market"
          title="One journal for everything you trade"
          sub="Gold was just the start. Log stocks, crypto, forex, indices and futures in the same workspace and compare them on equal terms."
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ASSETS.map((a, i) => (
              <div key={a.name} style={{ animationDelay: `${i * 60}ms` }} className="card-surface card-hover animate-fade-up rounded-xl border border-border p-5">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-accent/25 to-gold/20 text-sm font-bold text-foreground">
                    {a.icon}
                  </div>
                  <span className="font-mono-num text-[10px] text-muted">{a.sample}</span>
                </div>
                <h3 className="mt-4 text-sm font-semibold">{a.name}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{a.body}</p>
              </div>
            ))}
          </div>
        </Section>
      </div>

      {/* 3 · Features */}
      <div id="features" className="scroll-mt-4">
        <Section eyebrow="Features" title="Everything between the chart and the lesson" sub="From the moment you enter a trade to the review a week later, every number comes from the same source.">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <div key={f.title} style={{ animationDelay: `${i * 60}ms` }} className="card-surface card-hover animate-fade-up rounded-xl border border-border p-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/15 text-accent">{f.icon}</div>
                <h3 className="mt-3 text-sm font-semibold">{f.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </Section>
      </div>

      {/* 4 · Product showcase */}
      <Section eyebrow="Inside the app" title="Insights you would otherwise miss" sub="Edgebook reads your journal and tells you what it found, with a heatmap of every trading day behind it.">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card-surface rounded-2xl border border-border p-5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <span className="text-gold">✦</span> Edge insights
            </div>
            <div className="mt-4 flex flex-col gap-3">
              {insights.map((i) => (
                <div key={i.title} className="flex gap-3 rounded-lg border border-border bg-surface-2/60 p-3">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      i.tone === "positive" ? "bg-green" : i.tone === "negative" ? "bg-red" : "bg-accent"
                    }`}
                  />
                  <div>
                    <div className="text-sm font-semibold">{i.title}</div>
                    <div className="mt-0.5 text-[12px] leading-relaxed text-muted">{i.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card-surface rounded-2xl border border-border p-5">
            <div className="text-sm font-semibold">Daily P&amp;L heatmap</div>
            <p className="mt-1 text-[12px] text-muted">Last 12 weeks of trading. Green days, red days, and the streaks between them.</p>
            <div className="mt-5 grid grid-flow-col grid-rows-7 gap-1 overflow-hidden">
              {Array.from({ length: 84 }).map((_, i) => {
                const d = days[i];
                const a = d ? 0.2 + 0.8 * Math.min(1, Math.abs(d.pnl) / maxDay) : 0;
                return (
                  <div
                    key={i}
                    className="aspect-square rounded-[3px]"
                    style={{ background: d ? (d.pnl >= 0 ? `rgba(34,197,94,${a})` : `rgba(239,68,68,${a})`) : "var(--surface-2)" }}
                  />
                );
              })}
            </div>
            <Link href="/dashboard" className="mt-5 inline-block text-xs font-medium text-accent hover:underline">
              Explore the full dashboard →
            </Link>
          </div>
        </div>
      </Section>

      {/* 5 · How it works */}
      <div id="how" className="scroll-mt-4">
        <Section eyebrow="How it works" title="From first trade to a measurable edge">
          <div className="grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="relative rounded-2xl border border-border bg-surface p-6">
                <div className="text-gradient font-mono-num text-4xl font-bold">{s.n}</div>
                <h3 className="mt-4 text-base font-semibold">{s.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </Section>
      </div>

      {/* 6 · Numbers */}
      <section className="mx-auto max-w-6xl px-5 pb-8">
        <div className="card-surface grid grid-cols-2 gap-6 rounded-2xl border border-border p-8 text-center md:grid-cols-4">
          {[
            { v: String(stats.totalTrades), l: "Demo trades" },
            { v: String(symbols), l: "Markets in the demo" },
            { v: "10", l: "Pages, one shared engine" },
            { v: "24", l: "Automated tests" },
          ].map((n) => (
            <div key={n.l}>
              <div className="text-gradient font-mono-num text-4xl font-bold">{n.v}</div>
              <div className="mt-1 text-[11px] uppercase tracking-wide text-muted">{n.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 7 · FAQ */}
      <div id="faq" className="scroll-mt-4">
        <Section eyebrow="FAQ" title="Questions, answered">
          <div className="mx-auto flex max-w-3xl flex-col gap-2">
            {FAQ.map((f) => (
              <details key={f.q} className="card-surface group rounded-xl border border-border px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold">
                  {f.q}
                  <span className="text-accent transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-[13px] leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </Section>
      </div>

      {/* 8 · Final CTA */}
      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-accent/20 via-surface to-gold/10 px-6 py-16 text-center">
          <h2 className="text-3xl font-semibold tracking-tight md:text-5xl">Stop guessing. Start measuring.</h2>
          <p className="mx-auto mt-4 max-w-xl text-[15px] text-muted">Open the live demo and explore 260 trades across four markets. No sign-up needed.</p>
          <Link
            href="/dashboard"
            className="mt-8 inline-block rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground shadow-[0_0_40px_-6px_rgba(99,102,241,0.9)] transition hover:opacity-90"
          >
            Launch the demo
          </Link>
          <div className="mt-10 flex flex-wrap justify-center gap-2">
            {STACK.map((s) => (
              <span key={s} className="rounded-full border border-border bg-surface/80 px-3 py-1 text-xs text-muted">
                {s}
              </span>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-border py-6 text-center text-[11px] text-muted">
        Edgebook demo · simulated trades for illustration only · not financial advice
      </footer>
    </div>
  );
}
