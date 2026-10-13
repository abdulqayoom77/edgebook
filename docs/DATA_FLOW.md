# Data Flow & Architecture

This document describes how every number on screen is produced, where all data
lives, and how it stays consistent. The same trade you log on the Backtesting
page must appear with the same derived P&L on the Dashboard, Analytics, Trades,
Research, Instruments, and Accounts pages — this is guaranteed by one shared
pipeline, not by page-specific copies.

## 1. Single source of truth

All application data lives in one Zustand store: `useJournalStore`
(`lib/store/index.ts`). Every page reads from it with selectors:

```ts
const trades = useJournalStore((s) => s.trades);
```

The store is the **only** place that mutates data. There is no page-local state
for journal/trade/account/instrument/strategy/backtest data. A full audit of
`app/` confirmed zero hardcoded or mock datasets — the only canned data is the
seed in `lib/seed.ts` (the real September 2025 XAUUSD record).

## 2. Central calculation layer

Derivative fields are computed once, centrally, and never recomputed in views:

| Concern | Module | Examples |
| --- | --- | --- |
| Trade geometry & R | `lib/calculations/trade.ts` | `computeTradeDerived` → pnl, realizedRR, rMultiple, plannedRR, result |
| Stats | `lib/calculations/stats.ts` | `computeStats` → netPnL, netR, win rate, profit factor, expectancy, drawdowns |
| Risk | `lib/calculations/risk.ts` | `computeAccountPerformance`, balance-before-trade |
| Grading | `lib/calculations/grading.ts` | `computeSetupScore`, score rules |
| Pips/units | `lib/calculations/pips.ts`, `instrument.ts`, `analysis.ts` | distance conversions |
| Research | `lib/research/engine.ts` | `analyzeSet`, `compareConditions`, `edgeScore`, R distribution, condition impact |

The store (`addTrade`/`updateTrade`) runs these calculators and stores derived
values on the trade itself, so all pages render the same numbers.

## 3. Shared filters

`filterTrades(trades, filter)` in `lib/research/filters.ts` is the one filter
implementation. Research uses it directly; other pages filter with the same
predicate semantics. A test asserts it is equivalent to a hand-rolled filter so
that Research, Dashboard, and Analytics can never disagree. `unit: filters`

## 4. CRUD propagation

All mutations (`addTrade`, `updateTrade`, `deleteTrade`, `addBacktest`, …) are
implemented in the store and are immediately visible to every subscribed page.
Deletes are **reference-safe**:

- Deleting a **backtest** cascades to its trades and detaches
  `settings.activeBacktestId`.
- Deleting an **account** nulls `accountId` on its trades and backtests and
  clears `settings.defaultAccountId`.
- Deleting a **strategy** nulls `strategyId` on its trades and backtests.
- Deleting an **instrument** nulls `instrumentId` references and removes its
  symbol from favorites (trades keep the symbol string, so they stay intact).

`lib/diagnostics.ts` runs these invariants: unique app-wide ids, no dangling
references, `pnl === rMultiple × riskAmount` for TP/SL/BE, result/status
mapping, `isRealTrade` consistency, trade numbers unique per backtest.

## 5. Persistence

### Local (offline-first)
- On every mutation the store calls `persist()` → `lib/storage/local.ts`
  writes the full state to `localStorage["gold-journal:v2"]`.
- On boot `hydrate()` loads localStorage synchronously (fast first paint), then
  reconciles with the server.
- V1 data is auto-migrated (`lib/migration.ts`).

### Remote (PostgreSQL / Neon)
- `DATABASE_URL` (`.env.local`, gitignored) → `lib/db.ts` (server only).
- One table, one canonical JSONB blob:
  `app_state(id=1, version, data, updated_at)`.
- API: `app/api/state/route.ts` — `GET` returns `{ data, updatedAt }`,
  `PUT` upserts the blob and returns the new `updatedAt`.
- Sync orchestration: `lib/sync/remote.ts`.
  - `persist()` → `schedulePush()` (debounced 700 ms) → `PUT /api/state`.
  - Boot and window `focus`/`visibilitychange` → `syncFromServer()`.
  - Reconcile rule: **the newest writer wins**, compared by `updatedAt`
    timestamps, stored under `localStorage["gold-journal:sync-meta:v2"]`.
  - Sync status (idle / syncing / offline / error) is exposed on the store and
    shown as a pill in the bottom-right corner via `AppShell`.

```
 user edits trade
      │ addTrade/updateTrade/deleteTrade (store)
      ▼
 derived calc (lib/calculations)  ──►  every page re-renders same numbers
      │
      ▼
persist() ────────────────────────► localStorage (gold-journal:v2)
      │
      └─ schedulePush() ──────────► PUT /api/state ──► Neon app_state
                                                     (data JSONB, updated_at)

boot: hydrate() ─► localStorage ─► render
         │
         └─ syncFromServer() ─► GET /api/state ─► adopt if server newer
```

## 6. Import / export integrity

- Export (`Settings → Export JSON`) serializes the same `PersistedJournalData`
  shape that `importData()` accepts, so files round-trip losslessly.
- `resetToSeed()` restores the canonical September 2025 dataset.
- A test verifies `importData(exportPayload)` reproduces every slice exactly.

## 7. Tests & diagnostics

- `npm test` (`vitest run`) executes `tests/data-integrity.spec.ts` (CRUD
  spread, filter equivalence, delete-safety, import/export round-trip) and
  `tests/diagnostics.spec.ts` (invariants above).
- `tests/db-connectivity.spec.ts` runs a live write/read round-trip against
  the configured Neon database; it is skipped when `DATABASE_URL` is unset.
- The diagnostic itself (`runConsistencyDiagnostics`) is a pure function that
  can be run against any state — see the tests for the canonical usage.

## 8. Acceptance

End-to-end check after setup: log one trade, open Dashboard, Analytics,
Backtesting, Trades, and Research — the count, net P&L, and R multiples must
match everywhere, and deleting the trade must restore the pre-trade numbers.
With `DATABASE_URL` configured, refresh twice across two browser tabs and
confirm the bottom-right pill shows "Saved" and both tabs converge.