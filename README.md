# Edgebook

A multi-asset trading journal and backtesting workbench for stocks, crypto, forex, gold and indices. Log every setup as structured data, then see which
conditions, sessions and habits actually make money.

**Highlights**

- Performance dashboard: equity curve, drawdown, R-multiple distribution, daily P&L heatmap
- Backtesting sessions across gold, forex, crypto and indices
- Research engine that slices edge by setup, session, emotion and more
- Strategy templates, daily journal, multi-account risk tracking
- One shared calculation layer, so every page shows the same numbers (see `docs/DATA_FLOW.md`)

**Stack:** Next.js, React 19, TypeScript, Tailwind CSS, Zustand, Recharts, Neon Postgres, Vitest

## Run locally

```bash
npm install
npm run dev        # your own data, optional Neon sync via DATABASE_URL in .env.local
npm run dev:demo   # demo mode on http://localhost:3100
npm test
```

## Public demo

Set `NEXT_PUBLIC_DEMO_MODE=true` (or run `npm run build:demo`). Demo mode loads 260 deterministic sample trades
(`lib/demo.ts`), disables all server sync, and shows a "Demo" banner with a reset button. No database is needed.

### Deploy to Vercel

1. Push the repo to GitHub and import it in Vercel.
2. Add the environment variable `NEXT_PUBLIC_DEMO_MODE` = `true`. Leave `DATABASE_URL` unset.
3. Deploy. The landing page is `/`, the app is `/dashboard`.

Add screenshots to `docs/screenshots/` and reference them here for your portfolio write-up.

> The demo trades are simulated for illustration only. Not financial advice.
