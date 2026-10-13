import { buildDemoState } from "@/lib/demo";
import { computeEquityCurve, computeStats } from "@/lib/calculations/stats";
import { computeDailyPnl } from "@/lib/calculations/showcase";
import { computeInsights } from "@/lib/calculations/insights";
import { Nav } from "@/components/landing/Nav";
import { Hero } from "@/components/landing/Hero";
import { LiveDemo, type FeedTrade } from "@/components/landing/LiveDemo";
import { MarketTabs, type MarketInfo } from "@/components/landing/MarketTabs";
import { Reveal, SpotlightCard } from "@/components/landing/primitives";
import { Bento, Faq, FinalCta, Heatmap, InsightList, NumbersBand, Steps } from "@/components/landing/Sections";
import type { Trade } from "@/types/trade";

const MARKET_META = [
  { id: "METALS", name: "Gold & metals", icon: "Au", blurb: "Pip conventions you define, session-aware stats and SMC tagging built for gold and silver.", symbols: ["XAUUSD", "XAGUSD"] },
  { id: "FOREX", name: "Forex", icon: "€$", blurb: "Pip-accurate distances, per-pair position sizing and London / New York session breakdowns.", symbols: ["EURUSD", "GBPUSD", "USDJPY"] },
  { id: "CRYPTO", name: "Crypto", icon: "₿", blurb: "24/7 markets, USDT accounts and weekend-versus-weekday performance in one view.", symbols: ["BTCUSDT", "ETHUSDT", "SOLUSDT"] },
  { id: "STOCK", name: "Stocks & ETFs", icon: "▲", blurb: "Journal swing and day trades with share-based risk, earnings tags and sector filters.", symbols: ["AAPL", "NVDA", "SPY", "TSLA"] },
  { id: "INDEX", name: "Indices", icon: "≋", blurb: "Point-based stops, cash-open setups and index-specific session analysis.", symbols: ["NAS100", "US30", "SPX500"] },
  { id: "FUTURES", name: "Futures & more", icon: "⛁", blurb: "Any instrument works. Define tick size, contract size and point value once.", symbols: ["ES", "NQ", "CL", "Custom"] },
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

const STACK = ["Next.js", "React 19", "TypeScript", "Tailwind CSS", "Zustand", "Recharts", "Framer Motion", "Neon Postgres", "Vitest"];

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

function Section({ id, eyebrow, title, sub, children }: { id?: string; eyebrow: string; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="relative mx-auto max-w-6xl scroll-mt-16 px-5 py-20 md:py-28">
      <Reveal className="mx-auto max-w-2xl text-center">
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">{eyebrow}</span>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-5xl">{title}</h2>
        {sub && <p className="mt-4 text-[15px] leading-relaxed text-muted">{sub}</p>}
      </Reveal>
      <div className="mt-14">{children}</div>
    </section>
  );
}

function sortKey(t: Trade) {
  return t.date + t.time;
}

export default function Home() {
  const { trades } = buildDemoState();
  const stats = computeStats(trades);
  const spark = computeEquityCurve(trades, 10000).map((p) => p.balance);
  const insights = computeInsights(trades).slice(0, 3);
  const days = computeDailyPnl(trades).slice(-84);
  const maxDay = Math.max(...days.map((d) => Math.abs(d.pnl)), 1);
  const heat = days.map((d) => ({ pnl: d.pnl, a: 0.2 + 0.8 * Math.min(1, Math.abs(d.pnl) / maxDay) }));
  const symbols = new Set(trades.map((t) => t.symbol)).size;

  // Interleave markets so the live feed shows variety.
  const ordered = [...trades].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  const feed: FeedTrade[] = ordered
    .filter((_, i) => i % 5 === 0)
    .slice(0, 48)
    .map((t) => ({
      symbol: t.symbol,
      direction: t.direction,
      status: t.status === "TP" || t.status === "SL" ? t.status : "BE",
      r: t.rMultiple,
      pnl: t.pnl,
      setup: t.setupTags[0] ?? "Setup",
    }));

  const markets: MarketInfo[] = MARKET_META.map((m) => {
    const subset = trades.filter((t) => t.assetClass === m.id);
    if (subset.length === 0) return m;
    const s = computeStats(subset);
    return {
      ...m,
      data: {
        trades: s.totalTrades,
        winRate: s.winRate,
        avgR: s.avgR,
        netPnl: s.netPnl,
        spark: computeEquityCurve(subset, 10000).map((p) => p.balance),
      },
    };
  });

  return (
    <div className="relative overflow-x-clip">
      <Nav />
      <Hero
        netPnl={stats.netPnl}
        winRate={stats.winRate}
        profitFactor={stats.profitFactor}
        avgR={stats.avgR}
        trades={stats.totalTrades}
        spark={spark}
      />

      <div className="relative overflow-hidden border-y border-border bg-surface/60 py-2.5 backdrop-blur">
        <div className="marquee gap-10 font-mono-num text-xs">
          {[...TICKER, ...TICKER, ...TICKER, ...TICKER].map((t, i) => (
            <span key={i} className="flex items-center gap-2 pr-10">
              <span className="font-semibold">{t.s}</span>
              <span className="text-muted">{t.p}</span>
              <span className={t.c.startsWith("-") ? "text-red" : "text-green"}>{t.c}</span>
            </span>
          ))}
        </div>
      </div>

      <Section id="markets" eyebrow="Every market" title="One journal for everything you trade" sub="Gold was just the start. Switch markets below and the stats come straight from the demo data.">
        <MarketTabs markets={markets} />
      </Section>

      <Section id="live" eyebrow="Watch it work" title="Trades in, insight out" sub="A simulated feed of demo trades building an equity curve in real time. Hover to pause.">
        <Reveal>
          <LiveDemo feed={feed} />
        </Reveal>
      </Section>

      <Section id="features" eyebrow="Features" title="Everything between the chart and the lesson">
        <Bento />
      </Section>

      <Section eyebrow="Inside the app" title="Insights you would otherwise miss" sub="Edgebook reads your journal and tells you what it found, with a heatmap of every trading day behind it.">
        <div className="grid gap-4 lg:grid-cols-2">
          <Reveal>
            <SpotlightCard className="h-full p-6">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <span className="text-gold">✦</span> Edge insights
              </div>
              <InsightList insights={insights} />
            </SpotlightCard>
          </Reveal>
          <Reveal delay={0.1}>
            <SpotlightCard className="h-full p-6">
              <div className="text-sm font-semibold">Daily P&amp;L heatmap</div>
              <p className="mt-1 text-[12px] text-muted">The last 12 weeks. Hover a day to zoom in.</p>
              <Heatmap days={heat} />
            </SpotlightCard>
          </Reveal>
        </div>
      </Section>

      <Section id="how" eyebrow="How it works" title="From first trade to a measurable edge">
        <Steps steps={STEPS} />
      </Section>

      <section className="mx-auto max-w-6xl px-5 pb-8">
        <NumbersBand
          items={[
            { to: stats.totalTrades, label: "Demo trades" },
            { to: symbols, label: "Markets in the demo" },
            { to: 10, label: "Pages, one shared engine" },
            { to: 24, label: "Automated tests" },
          ]}
        />
      </section>

      <Section id="faq" eyebrow="FAQ" title="Questions, answered">
        <Faq items={FAQ} />
      </Section>

      <section className="mx-auto max-w-6xl px-5 pb-24">
        <FinalCta stack={STACK} />
      </section>

      <footer className="border-t border-border py-8 text-center text-[11px] text-muted">
        Edgebook demo · simulated trades for illustration only · not financial advice
      </footer>
    </div>
  );
}
