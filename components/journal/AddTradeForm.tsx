"use client";

import { useEffect, useMemo, useState } from "react";
import { useJournalStore } from "@/lib/store";
import { useUIStore } from "@/lib/store/ui";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Segmented } from "@/components/ui/Segmented";
import { Input, Label, TextArea } from "@/components/ui/Input";
import { InstrumentSelect, AssetBadge } from "@/components/ui/InstrumentSelect";
import { Instrument, MOVEMENT_UNIT_LABELS } from "@/types/instrument";
import { Account } from "@/types/account";
import {
  Bias,
  ChochState,
  ConfirmationTag,
  CONFIRMATION_OPTIONS,
  Direction,
  EntryQuality,
  FailureReasonTag,
  FAILURE_REASON_OPTIONS,
  HtfAlignment,
  LiquidityTag,
  LIQUIDITY_OPTIONS,
  MarketStructureLeg,
  OBQuality,
  OrderBlockTag,
  ORDER_BLOCK_OPTIONS,
  PresenceState,
  Session,
  StructureLocation,
  TradeResult,
  TradeStatus,
  TradingBias,
  WouldTakeAgain,
  YesNo,
  TRADE_STATUSES,
  TRADE_CATEGORIES,
  TRADE_CATEGORY_LABELS,
  TradeCategory,
  ExecutionQuality,
  EXECUTION_QUALITY_OPTIONS,
  EmotionTag,
  EMOTION_OPTIONS,
  NewTrade,
} from "@/types/trade";
import {
  computeTradeDerived,
  formatCurrency,
  formatR,
  formatPercent,
} from "@/lib/calculations/trade";
import {
  computePositionSize,
  formatDistance,
} from "@/lib/calculations/instrument";

const SESSIONS: Session[] = [
  "Asia",
  "London",
  "New York",
  "London/NY Overlap",
  "Other",
];
const BIAS_OPTIONS: Bias[] = ["Bullish", "Bearish", "Neutral"];
const TRADING_BIAS: TradingBias[] = ["Buy Side", "Sell Side", "No Trade"];
const ENTRY_QUALITY: EntryQuality[] = ["A+", "A", "B", "C", "Invalid"];
const OB_QUALITY: OBQuality[] = [
  "Fresh",
  "Mitigated",
  "Re-tested",
  "Invalidated",
];
const STRUCTURE_LOCATION: StructureLocation[] = [
  "Discount",
  "Premium",
  "Equilibrium",
];
const MS_LEG: MarketStructureLeg[] = [
  "New leg",
  "Existing leg",
  "End of leg",
  "Unsure",
];
const PRESENCE: PresenceState[] = ["Present", "Absent", "Unsure"];
const CHOCH: ChochState[] = ["Present", "Absent", "Not required"];
const YES_NO: YesNo[] = ["Yes", "No"];
const HTF_ALIGN: HtfAlignment[] = ["Aligned", "Counter-trend", "Neutral"];
const WOULD_AGAIN: WouldTakeAgain[] = ["YES", "NO", "CONDITIONAL"];

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}
function nowHM() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

const STATUS_HINT: Record<TradeStatus, string> = {
  TP: "Closed at take profit",
  SL: "Closed at stop loss",
  BE: "Moved to breakeven, closed at entry",
  Partial: "Closed in multiple legs / partials",
  "Manual Exit": "Closed manually",
  Cancelled: "No position taken (0 risk)",
};

const STATUS_RESULT: Record<TradeStatus, TradeResult> = {
  TP: "TP",
  SL: "SL",
  BE: "BE",
  Partial: "Manual",
  "Manual Exit": "Manual",
  Cancelled: "Manual",
};

function emptyInstrument(symbol: string): Instrument {
  return {
    id: `inst-${symbol.toLowerCase()}`,
    symbol,
    name: symbol,
    assetClass: "OTHER",
    quoteCurrency: "USD",
    pipSize: null,
    pointSize: null,
    decimalPlaces: 2,
    contractSize: null,
    pointValue: null,
    pipValue: null,
    movementUnit: "price",
    defaultSessionTimezone: "UTC",
    active: true,
    favorite: false,
    createdAt: "",
    updatedAt: "",
  };
}

interface PartialRow {
  id: string;
  price: string;
  pct: string;
}

let partialSeq = 0;
function newPartialRow(): PartialRow {
  partialSeq += 1;
  return { id: `pc-${partialSeq}-${Date.now()}`, price: "", pct: "" };
}

export function AddTradeForm() {
  const open = useUIStore((s) => s.addTradeOpen);
  const editingId = useUIStore((s) => s.editingTradeId);
  const copyId = useUIStore((s) => s.copyTradeId);
  const formMode = useUIStore((s) => s.formMode);
  const close = useUIStore((s) => s.closeAddTrade);

  const trades = useJournalStore((s) => s.trades);
  const backtests = useJournalStore((s) => s.backtests);
  const accounts = useJournalStore((s) => s.accounts);
  const strategies = useJournalStore((s) => s.strategies);
  const instruments = useJournalStore((s) => s.instruments);
  const settings = useJournalStore((s) => s.settings);
  const addTrade = useJournalStore((s) => s.addTrade);
  const updateTrade = useJournalStore((s) => s.updateTrade);
  const deleteTrade = useJournalStore((s) => s.deleteTrade);
  const markInstrumentUsed = useJournalStore((s) => s.markInstrumentUsed);

  const activeBacktest =
    backtests.find((b) => b.id === settings.activeBacktestId) ?? backtests[0];
  const editingTrade = editingId
    ? trades.find((t) => t.id === editingId)
    : null;
  const copyTrade = copyId ? trades.find((t) => t.id === copyId) : null;
  const source = editingTrade ?? copyTrade;

  const defaultSymbol = activeBacktest?.symbol ?? "";
  const defaultAccountId =
    activeBacktest?.accountId ?? settings.defaultAccountId ?? null;

  const [symbol, setSymbol] = useState(defaultSymbol);
  const [accountId, setAccountId] = useState<string | null>(defaultAccountId);
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState(nowHM());
  const [session, setSession] = useState<Session>("London");
  const [direction, setDirection] = useState<Direction>("BUY");
  const [entry, setEntry] = useState("");
  const [stopLoss, setStopLoss] = useState("");
  const [takeProfit, setTakeProfit] = useState("");
  const [status, setStatus] = useState<TradeStatus | null>(null);
  const [manualPnl, setManualPnl] = useState("");
  const [exitPrice, setExitPrice] = useState("");
  const [maxRR, setMaxRR] = useState("");
  const [partials, setPartials] = useState<PartialRow[]>([]);
  const [riskAmount, setRiskAmount] = useState(
    String(settings.riskPerTrade || 25),
  );
  const [riskPercent, setRiskPercent] = useState(
    String(settings.riskPercent || 0),
  );
  const [category, setCategory] = useState<TradeCategory>("REAL");

  const [htfBias, setHtfBias] = useState<Bias>("Neutral");
  const [ltfBias, setLtfBias] = useState<Bias>("Neutral");
  const [tradingBias, setTradingBias] = useState<TradingBias>("No Trade");

  const [orderBlocks, setOrderBlocks] = useState<OrderBlockTag[]>([]);
  const [confirmations, setConfirmations] = useState<ConfirmationTag[]>([]);
  const [liquidityEvents, setLiquidityEvents] = useState<LiquidityTag[]>([]);
  const [entryQuality, setEntryQuality] = useState<EntryQuality>("B");
  const [setupTags, setSetupTags] = useState<string[]>([]);
  const [customTags, setCustomTags] = useState<string[]>([]);

  const [obQuality, setObQuality] = useState<OBQuality | null>(null);
  const [structureLocation, setStructureLocation] =
    useState<StructureLocation | null>(null);
  const [msLeg, setMsLeg] = useState<MarketStructureLeg | null>(null);
  const [inducement, setInducement] = useState<PresenceState | null>(null);
  const [choch, setChoch] = useState<ChochState | null>(null);
  const [liquidityTaken, setLiquidityTaken] = useState<YesNo | null>(null);
  const [htfAlignment, setHtfAlignment] = useState<HtfAlignment | null>(null);
  const [executionQuality, setExecutionQuality] =
    useState<ExecutionQuality | null>(null);
  const [emotions, setEmotions] = useState<EmotionTag[]>([]);

  const [notes, setNotes] = useState("");
  const [failureReasons, setFailureReasons] = useState<FailureReasonTag[]>([]);
  const [whatShouldHaveDone, setWhatShouldHaveDone] = useState("");
  const [wouldTakeAgain, setWouldTakeAgain] = useState<WouldTakeAgain | null>(
    null,
  );
  const [strategyId, setStrategyId] = useState<string | null>(null);

  const instrument =
    instruments.find((i) => i.symbol === symbol) ??
    (symbol ? emptyInstrument(symbol) : null);

  // Initialize form state from the trade being edited/copied only when the sheet opens.
  // Bulk assignment is intentional — the form is a disposable editor seeded from store data.
  useEffect(() => {
    if (!open) return;
    const s = source;
    if (s) {
      const keepSetup = formMode === "repeat-setup";
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSymbol(s.symbol);
      setAccountId(s.accountId ?? defaultAccountId);
      setDate(s.date);
      setTime(s.time);
      setSession(s.session);
      setDirection(s.direction);
      setEntry(String(s.entry));
      setStopLoss(String(s.stopLoss));
      setTakeProfit(String(s.takeProfit));
      setStatus(s.status);
      setManualPnl(String(s.pnl));
      setExitPrice(s.exitPrice != null ? String(s.exitPrice) : "");
      setMaxRR(s.maxRR != null ? String(s.maxRR) : "");
      setPartials(
        s.partialExits.map((p) => ({
          id: p.id,
          price: String(p.price),
          pct: String(p.closedPct),
        })),
      );
      setRiskAmount(String(s.riskAmount));
      setRiskPercent(String(settings.riskPercent || 0));
      setCategory(s.category);
      setHtfBias(s.htfBias);
      setLtfBias(s.ltfBias);
      setTradingBias(s.tradingBias);
      setOrderBlocks(s.orderBlocks);
      setConfirmations(s.confirmations);
      setLiquidityEvents(s.liquidityEvents);
      setEntryQuality(s.entryQuality);
      setSetupTags(s.setupTags);
      setCustomTags(s.customTags);
      setObQuality(s.obQuality);
      setStructureLocation(s.structureLocation);
      setMsLeg(s.marketStructureLeg);
      setInducement(s.inducement);
      setChoch(s.choch);
      setLiquidityTaken(s.liquidityTaken);
      setHtfAlignment(s.htfAlignment);
      setExecutionQuality(s.executionQuality);
      setEmotions(s.emotions);
      setNotes(keepSetup ? "" : s.notes);
      setFailureReasons(keepSetup ? [] : s.failureReasons);
      setWhatShouldHaveDone(keepSetup ? "" : s.whatShouldHaveDone);
      setWouldTakeAgain(s.wouldTakeAgain);
      setStrategyId(s.strategyId);
      if (keepSetup && entry !== "") {
        // repeat-setup: clear the transaction side, keep the confluence model
        setEntry("");
        setStopLoss("");
        setTakeProfit("");
        setStatus(null);
        setManualPnl("");
        setExitPrice("");
        setMaxRR("");
        setPartials([]);
      }
    } else {
      setSymbol(defaultSymbol);
      setAccountId(defaultAccountId);
      setDate(todayISO());
      setTime(nowHM());
      setSession("London");
      setDirection("BUY");
      setEntry("");
      setStopLoss("");
      setTakeProfit("");
      setStatus(null);
      setManualPnl("");
      setExitPrice("");
      setMaxRR("");
      setPartials([]);
      setRiskAmount(
        String(activeBacktest?.riskPerTrade ?? settings.riskPerTrade ?? 25),
      );
      setRiskPercent(
        String(activeBacktest?.riskPercent ?? settings.riskPercent ?? 0),
      );
      setCategory("REAL");
      setHtfBias("Neutral");
      setLtfBias("Neutral");
      setTradingBias("No Trade");
      setOrderBlocks([]);
      setConfirmations([]);
      setLiquidityEvents([]);
      setEntryQuality("B");
      setSetupTags([]);
      setCustomTags([]);
      setObQuality(null);
      setStructureLocation(null);
      setMsLeg(null);
      setInducement(null);
      setChoch(null);
      setLiquidityTaken(null);
      setHtfAlignment(null);
      setExecutionQuality(null);
      setEmotions([]);
      setNotes("");
      setFailureReasons([]);
      setWhatShouldHaveDone("");
      setWouldTakeAgain(null);
      setStrategyId(activeBacktest?.strategyId ?? null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingId, copyId, formMode]);

  const account = accounts.find((a) => a.id === accountId) ?? null;
  const accountBalance =
    account?.startingBalance ??
    activeBacktest?.startingBalance ??
    settings.accountSize ??
    10000;

  useEffect(() => {
    if (!open) return;
    if (symbol) markInstrumentUsed(symbol);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, symbol]);

  const derived = useMemo(() => {
    const e = parseFloat(entry);
    const sl = parseFloat(stopLoss);
    const tp = parseFloat(takeProfit);
    if (!status || isNaN(e) || isNaN(sl) || isNaN(tp) || !instrument)
      return null;
    const risk = parseFloat(riskAmount) || 0;
    const parsedPartials = partials
      .map((p) => ({ price: parseFloat(p.price), pct: parseFloat(p.pct) }))
      .filter((p) => !isNaN(p.price) && !isNaN(p.pct) && p.pct > 0)
      .map((p, i) => ({
        id: `leg-${i}`,
        price: p.price,
        closedPct: Math.min(100, Math.max(0, p.pct)),
      }));
    const manual = manualPnl !== "" ? parseFloat(manualPnl) || 0 : null;
    return computeTradeDerived({
      direction,
      entry: e,
      stopLoss: sl,
      takeProfit: tp,
      status,
      riskAmount: risk,
      manualPnl: manual,
      exitPrice:
        exitPrice !== "" && !isNaN(parseFloat(exitPrice))
          ? parseFloat(exitPrice)
          : null,
      partialExits: parsedPartials,
    });
  }, [
    entry,
    stopLoss,
    takeProfit,
    status,
    riskAmount,
    manualPnl,
    exitPrice,
    partials,
    direction,
    instrument,
  ]);

  const positionSize = useMemo(() => {
    const e = parseFloat(entry);
    const sl = parseFloat(stopLoss);
    if (!instrument || isNaN(e) || isNaN(sl)) return null;
    return computePositionSize(instrument, parseFloat(riskAmount) || 0, e, sl);
  }, [instrument, entry, stopLoss, riskAmount]);

  const showFailureSection = derived != null && derived.pnl < 0;
  const isManualStatus =
    status === "Manual Exit" || status === "Cancelled" || status === "Partial";

  function toggle<T>(list: T[], value: T, setter: (v: T[]) => void) {
    setter(
      list.includes(value) ? list.filter((v) => v !== value) : [...list, value],
    );
  }

  function applyStrategy(id: string) {
    const strat = strategies.find((s) => s.id === id);
    if (!strat) return;
    setStrategyId(id === "" ? null : id);
    if (!strat) return;
    if (strategyId !== id) {
      if (strat.htfBias) setHtfBias(strat.htfBias);
      if (strat.ltfBias) setLtfBias(strat.ltfBias);
      if (strat.tradingBias) setTradingBias(strat.tradingBias);
      setOrderBlocks(strat.defaultOrderBlocks as OrderBlockTag[]);
      setConfirmations(strat.defaultConfirmations as ConfirmationTag[]);
      setLiquidityEvents(strat.defaultLiquidityEvents as LiquidityTag[]);
      setRiskAmount(String(strat.riskAmount));
    }
  }

  function handleInstrumentChange(instr: Instrument, sym: string) {
    setSymbol(sym);
    const acc = accounts.find((a) => a.id === accountId) ?? null;
    if (!acc && accounts.length === 1) setAccountId(accounts[0].id);
    const step =
      instr.pointSize ??
      (instr.decimalPlaces > 0
        ? 1 / Math.pow(10, instr.decimalPlaces)
        : undefined);
    if (step) {
      if (step >= 1) {
        setEntry(step.toFixed(0));
        setStopLoss(step.toFixed(0));
        setTakeProfit(step.toFixed(0));
      } else {
        setEntry(step.toString());
        setStopLoss(step.toString());
        setTakeProfit(step.toString());
      }
    }
  }

  function handleSave() {
    if (!activeBacktest || !status || !instrument) return;
    const e = parseFloat(entry);
    const sl = parseFloat(stopLoss);
    const tp = parseFloat(takeProfit);
    if (isNaN(e) || isNaN(sl) || isNaN(tp)) return;

    const parsedPartials = partials
      .map((p) => ({ price: parseFloat(p.price), pct: parseFloat(p.pct) }))
      .filter((p) => !isNaN(p.price) && !isNaN(p.pct) && p.pct > 0)
      .map((p, i) => ({
        id: `leg-${Date.now()}-${i}`,
        price: p.price,
        closedPct: Math.min(100, Math.max(0, p.pct)),
      }));

    const effExit =
      exitPrice !== "" && !isNaN(parseFloat(exitPrice))
        ? parseFloat(exitPrice)
        : null;
    const manualPnlVal =
      isManualStatus && manualPnl !== ""
        ? parseFloat(manualPnl) || 0
        : status === "Cancelled" && effExit == null
          ? 0
          : null;
    const maxRRVal = maxRR.trim() === "" ? null : parseFloat(maxRR);

    const reasons = [
      ...orderBlocks,
      ...confirmations,
      ...liquidityEvents,
      ...setupTags,
    ];

    const payload: NewTrade = {
      backtestId: activeBacktest.id,
      accountId,
      symbol,
      instrumentId: instrument.id,
      assetClass: instrument.assetClass,
      movementUnit: instrument.movementUnit,
      date,
      time,
      timezone: account?.timezone ?? activeBacktest.timezone ?? "UTC",
      direction,
      entry: e,
      stopLoss: sl,
      takeProfit: tp,
      maxRR:
        maxRRVal != null && Number.isFinite(maxRRVal)
          ? Math.max(0, maxRRVal)
          : null,
      exitPrice: effExit,
      exitTime: null,
      riskAmount: parseFloat(riskAmount) || 0,
      positionSize: positionSize ? positionSize.amount : null,
      status,
      partialExits: parsedPartials,
      htfBias,
      ltfBias,
      tradingBias,
      htfTimeframe: null,
      ltfTimeframe: null,
      executionTimeframe: null,
      session,
      strategyId,
      orderBlocks,
      confirmations,
      liquidityEvents,
      setupTags,
      customTags,
      inducement,
      liquidityTaken,
      choch,
      bos: null,
      displacement: null,
      structureLocation,
      marketStructureLeg: msLeg,
      obQuality,
      htfAlignment,
      entryQuality,
      executionQuality,
      emotions,
      reasons,
      failureReasons: showFailureSection ? failureReasons : [],
      whatShouldHaveDone: showFailureSection ? whatShouldHaveDone : "",
      category,
      notes,
      wouldTakeAgain,
      screenshots: editingTrade?.screenshots ?? [],
      setupScore: null,
      setupGrade: null,
      manualPnl: manualPnlVal,
    };

    if (editingTrade) {
      updateTrade(editingTrade.id, payload);
    } else {
      addTrade(payload);
    }
    close();
  }

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "Enter") handleSave();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  const modePrefix =
    formMode === "edit" && editingTrade
      ? `Edit Trade #${editingTrade.tradeNumber}`
      : formMode === "repeat-setup"
        ? "Repeat Setup"
        : formMode === "duplicate"
          ? "Duplicate Trade"
          : "Add Trade";

  const canSave = !!(
    status &&
    entry &&
    stopLoss &&
    takeProfit &&
    symbol &&
    instrument
  );

  return (
    <Sheet
      open={open}
      onClose={close}
      title={modePrefix}
      widthClass="max-w-3xl"
      footer={
        <div className="flex items-center justify-between">
          {editingTrade ? (
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                deleteTrade(editingTrade.id);
                close();
              }}
            >
              Delete
            </Button>
          ) : (
            <span className="text-[11px] text-muted">
              Press Enter to save · Esc to close
            </span>
          )}
          <div className="flex gap-2">
            <Button variant="outline" size="md" onClick={close}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleSave}
              disabled={!canSave}
            >
              Save Trade
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        <Section title="Trade Basics">
          <Field label="Instrument">
            <InstrumentSelect
              value={symbol}
              onChange={handleInstrumentChange}
            />
          </Field>
          {instrument && (
            <div className="flex items-center gap-3 text-[11px] text-muted">
              <AssetBadge instrument={instrument} />
              <span>{instrument.name}</span>
              <span className="ml-auto font-mono-num">
                {instrument.pipSize != null
                  ? `1 pip = ${instrument.pipSize}`
                  : instrument.pointSize != null
                    ? `1 point = ${instrument.pointSize}`
                    : ""}{" "}
                · {MOVEMENT_UNIT_LABELS[instrument.movementUnit]}
              </span>
            </div>
          )}
          <Field label="Account">
            <div className="flex flex-wrap gap-2">
              {accounts.map((a: Account) => (
                <Chip
                  key={a.id}
                  active={accountId === a.id}
                  onClick={() => setAccountId(a.id)}
                >
                  {a.name}
                </Chip>
              ))}
              <Chip
                active={accountId === null}
                onClick={() => setAccountId(null)}
              >
                Backtest balance
              </Chip>
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date">
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </Field>
            <Field label="Time">
              <Input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Session">
            <div className="flex flex-wrap gap-2">
              {SESSIONS.map((s) => (
                <Chip
                  key={s}
                  active={session === s}
                  onClick={() => setSession(s)}
                >
                  {s}
                </Chip>
              ))}
            </div>
          </Field>
          <Field label="Direction">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setDirection("BUY")}
                className={`h-11 rounded-md text-sm font-bold tracking-wide border transition-colors ${
                  direction === "BUY"
                    ? "bg-green text-white border-green"
                    : "bg-surface-2 border-border text-muted"
                }`}
              >
                BUY
              </button>
              <button
                onClick={() => setDirection("SELL")}
                className={`h-11 rounded-md text-sm font-bold tracking-wide border transition-colors ${
                  direction === "SELL"
                    ? "bg-red text-white border-red"
                    : "bg-surface-2 border-border text-muted"
                }`}
              >
                SELL
              </button>
            </div>
          </Field>
        </Section>

        {strategies.length > 0 && (
          <Section title="Strategy Template">
            <div className="flex flex-wrap gap-2">
              {strategies.map((s) => (
                <Chip
                  key={s.id}
                  active={strategyId === s.id}
                  onClick={() => applyStrategy(s.id)}
                >
                  {s.name}
                </Chip>
              ))}
              <Chip
                active={strategyId === null}
                onClick={() => applyStrategy("")}
              >
                None
              </Chip>
            </div>
          </Section>
        )}

        <Section title="Prices">
          <div className="grid grid-cols-3 gap-3">
            <Field label="Entry">
              <Input
                inputMode="decimal"
                placeholder="3480.00"
                value={entry}
                onChange={(e) => setEntry(e.target.value)}
              />
            </Field>
            <Field label="Stop Loss">
              <Input
                inputMode="decimal"
                placeholder="3470.00"
                value={stopLoss}
                onChange={(e) => setStopLoss(e.target.value)}
              />
            </Field>
            <Field label="Take Profit">
              <Input
                inputMode="decimal"
                placeholder="3510.00"
                value={takeProfit}
                onChange={(e) => setTakeProfit(e.target.value)}
              />
            </Field>
          </div>
          {instrument && derived && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono-num text-muted bg-surface-2 border border-border rounded-md px-3 py-2">
              <span>
                SL Distance:{" "}
                <b className="text-foreground">
                  {formatDistance(
                    instrument,
                    Math.abs(parseFloat(entry) - parseFloat(stopLoss)),
                  )}
                </b>
              </span>
              <span>
                Planned RR:{" "}
                <b className="text-foreground">
                  1:{derived.plannedRR.toFixed(2)}
                </b>
              </span>
              <span>
                Potential Profit:{" "}
                <b className="text-foreground">
                  {formatCurrency(
                    (parseFloat(riskAmount) || 0) * derived.plannedRR,
                  )}
                </b>
              </span>
            </div>
          )}
          {positionSize && positionSize.configurable && (
            <div className="text-xs text-muted">
              Position size:{" "}
              <b className="text-foreground font-mono-num">
                {positionSize.detail}
              </b>
            </div>
          )}
          {positionSize && !positionSize.configurable && (
            <div className="text-xs text-muted">{positionSize.detail}</div>
          )}
        </Section>

        <Section title="Risk">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Risk per Trade ($)">
              <Input
                inputMode="decimal"
                value={riskAmount}
                onChange={(e) => setRiskAmount(e.target.value)}
              />
            </Field>
            <Field label={`Risk (% of ~${formatCurrency(accountBalance)})`}>
              <Input
                inputMode="decimal"
                value={riskPercent}
                onChange={(e) => {
                  setRiskPercent(e.target.value);
                  const pct = parseFloat(e.target.value);
                  if (!isNaN(pct) && pct > 0)
                    setRiskAmount(
                      String(Math.round(accountBalance * pct) / 100),
                    );
                }}
              />
            </Field>
          </div>
        </Section>

        <Section title="Result">
          <div className="grid grid-cols-3 gap-2">
            {TRADE_STATUSES.map((s) => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                className={`h-9 rounded-md text-xs font-semibold border transition-colors ${
                  status === s
                    ? "bg-accent text-accent-foreground border-accent"
                    : "bg-surface-2 border-border text-muted"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="text-[11px] text-muted -mt-1">
            {status ? STATUS_HINT[status] : "Select how this trade closed"}
          </div>
          {(status === "TP" || status === "SL" || status === "BE") && (
            <Field label="Exit Price (pre-filled from result)">
              <Input
                inputMode="decimal"
                value={exitPrice}
                placeholder={
                  status === "TP"
                    ? String(takeProfit)
                    : status === "SL"
                      ? String(stopLoss)
                      : "Entry"
                }
                onChange={(e) => setExitPrice(e.target.value)}
              />
            </Field>
          )}
          {(status === "Manual Exit" || status === "Cancelled") && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Exit Price">
                <Input
                  inputMode="decimal"
                  value={exitPrice}
                  onChange={(e) => setExitPrice(e.target.value)}
                />
              </Field>
              <Field label="Manual P&L ($)">
                <Input
                  inputMode="decimal"
                  value={manualPnl}
                  onChange={(e) => setManualPnl(e.target.value)}
                />
              </Field>
            </div>
          )}
          {status === "Partial" && (
            <div className="flex flex-col gap-2">
              <Field label="Partial Exits (price · % closed)">
                {partials.length === 0 && (
                  <div className="text-xs text-muted">
                    No legs yet — add at least one.
                  </div>
                )}
                {partials.map((p) => (
                  <div key={p.id} className="flex items-center gap-2">
                    <Input
                      inputMode="decimal"
                      placeholder="Price"
                      value={p.price}
                      onChange={(e) =>
                        setPartials((arr) =>
                          arr.map((x) =>
                            x.id === p.id ? { ...x, price: e.target.value } : x,
                          ),
                        )
                      }
                    />
                    <Input
                      inputMode="decimal"
                      placeholder="%"
                      value={p.pct}
                      onChange={(e) =>
                        setPartials((arr) =>
                          arr.map((x) =>
                            x.id === p.id ? { ...x, pct: e.target.value } : x,
                          ),
                        )
                      }
                    />
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() =>
                        setPartials((arr) => arr.filter((x) => x.id !== p.id))
                      }
                    >
                      ×
                    </Button>
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setPartials((arr) => [...arr, newPartialRow()])
                  }
                >
                  Add leg
                </Button>
              </Field>
            </div>
          )}
          {status === "Cancelled" && derived == null && (
            <div className="text-xs text-muted">
              Cancelled trades record 0 P&L unless a manual value is given.
            </div>
          )}
          {derived && (
            <div
              className={`flex flex-wrap gap-x-4 gap-y-1 text-sm font-mono-num rounded-md px-3 py-2 border ${
                derived.pnl >= 0
                  ? "bg-green-soft border-green text-green"
                  : "bg-red-soft border-red text-red"
              }`}
            >
              <span>
                P&L: <b>{formatCurrency(derived.pnl)}</b>
              </span>
              <span>
                R: <b>{formatR(derived.rMultiple)}</b>
              </span>
              <span>
                Equity %:{" "}
                <b>{formatPercent((derived.pnl / accountBalance) * 100)}</b>
              </span>
              <span className="text-muted">
                Result: <b>{STATUS_RESULT[status as TradeStatus]}</b>
              </span>
            </div>
          )}
        </Section>

        <Section title="Strategy Potential">
          <Field label="Maximum RR">
            <Input
              inputMode="decimal"
              placeholder="5.0R"
              value={maxRR}
              onChange={(e) => setMaxRR(e.target.value)}
            />
            <div className="text-[11px] text-muted mt-1">
              How far did price move in your favor after entry?
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {["1", "1.5", "2", "2.5", "3", "4", "5", "6"].map((value) => (
                <Chip
                  key={value}
                  active={maxRR === value}
                  onClick={() => setMaxRR(value)}
                >
                  {value === "6" ? "6R+" : `${value}R`}
                </Chip>
              ))}
              {maxRR && <Chip onClick={() => setMaxRR("")}>Clear</Chip>}
            </div>
          </Field>
          {derived && (
            <div className="grid grid-cols-3 gap-2 text-xs font-mono-num bg-surface-2 border border-border rounded-md px-3 py-2">
              <span>
                Target{" "}
                <b className="block text-foreground">
                  {derived.plannedRR.toFixed(2)}R
                </b>
              </span>
              <span>
                Captured{" "}
                <b
                  className={
                    derived.realizedRR >= 0
                      ? "block text-green"
                      : "block text-red"
                  }
                >
                  {derived.realizedRR.toFixed(2)}R
                </b>
              </span>
              <span>
                Potential{" "}
                <b className="block text-foreground">
                  {maxRR && Number.isFinite(parseFloat(maxRR))
                    ? `${parseFloat(maxRR).toFixed(2)}R`
                    : "Not recorded"}
                </b>
              </span>
            </div>
          )}
        </Section>

        <Section title="Category">
          <div className="grid grid-cols-2 gap-2">
            {TRADE_CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`h-10 rounded-md text-xs font-semibold border transition-colors ${
                  category === c
                    ? "bg-accent text-accent-foreground border-accent"
                    : "bg-surface-2 border-border text-muted"
                }`}
              >
                {TRADE_CATEGORY_LABELS[c]}
              </button>
            ))}
          </div>
        </Section>

        <Section title="Market Structure">
          <Field label="1H Bias">
            <Segmented
              options={BIAS_OPTIONS.map((b) => ({ value: b, label: b }))}
              value={htfBias}
              onChange={setHtfBias}
            />
          </Field>
          <Field label="15M Bias">
            <Segmented
              options={BIAS_OPTIONS.map((b) => ({ value: b, label: b }))}
              value={ltfBias}
              onChange={setLtfBias}
            />
          </Field>
          <Field label="Trading Bias">
            <Segmented
              options={TRADING_BIAS.map((b) => ({ value: b, label: b }))}
              value={tradingBias}
              onChange={setTradingBias}
            />
          </Field>
        </Section>

        <Section title="Setup / Entry Model">
          <Field label="Order Block">
            <TagRow
              options={ORDER_BLOCK_OPTIONS as unknown as string[]}
              selected={orderBlocks}
              onToggle={(v) =>
                toggle(orderBlocks, v as OrderBlockTag, setOrderBlocks)
              }
            />
          </Field>
          <Field label="Confirmation">
            <TagRow
              options={CONFIRMATION_OPTIONS as unknown as string[]}
              selected={confirmations}
              onToggle={(v) =>
                toggle(confirmations, v as ConfirmationTag, setConfirmations)
              }
            />
          </Field>
          <Field label="Liquidity / Inducement">
            <TagRow
              options={LIQUIDITY_OPTIONS as unknown as string[]}
              selected={liquidityEvents}
              onToggle={(v) =>
                toggle(liquidityEvents, v as LiquidityTag, setLiquidityEvents)
              }
            />
          </Field>
          <Field label="Extra Setup Tags">
            <TagRow
              options={[
                "FVG",
                "Breaker",
                "Mitigation Block",
                "OTE",
                "Raiders",
                "Judas Swing",
                "Power of 3",
              ]}
              selected={setupTags}
              onToggle={(v) => toggle(setupTags, v, setSetupTags)}
            />
          </Field>
          <Field label="Entry Quality">
            <Segmented
              options={ENTRY_QUALITY.map((q) => ({ value: q, label: q }))}
              value={entryQuality}
              onChange={setEntryQuality}
            />
          </Field>
        </Section>

        <Section title="SMC Details">
          <Field label="OB Quality">
            <Segmented
              options={OB_QUALITY.map((v) => ({ value: v, label: v }))}
              value={obQuality}
              onChange={setObQuality}
            />
          </Field>
          <Field label="Structure Location">
            <Segmented
              options={STRUCTURE_LOCATION.map((v) => ({ value: v, label: v }))}
              value={structureLocation}
              onChange={setStructureLocation}
            />
          </Field>
          <Field label="Market Structure Leg">
            <Segmented
              options={MS_LEG.map((v) => ({ value: v, label: v }))}
              value={msLeg}
              onChange={setMsLeg}
            />
          </Field>
          <Field label="Inducement">
            <Segmented
              options={PRESENCE.map((v) => ({ value: v, label: v }))}
              value={inducement}
              onChange={setInducement}
            />
          </Field>
          <Field label="CHoCH">
            <Segmented
              options={CHOCH.map((v) => ({ value: v, label: v }))}
              value={choch}
              onChange={setChoch}
            />
          </Field>
          <Field label="Liquidity Taken?">
            <Segmented
              options={YES_NO.map((v) => ({ value: v, label: v }))}
              value={liquidityTaken}
              onChange={setLiquidityTaken}
            />
          </Field>
          <Field label="HTF Alignment">
            <Segmented
              options={HTF_ALIGN.map((v) => ({ value: v, label: v }))}
              value={htfAlignment}
              onChange={setHtfAlignment}
            />
          </Field>
          <Field label="Execution Quality">
            <Segmented
              options={EXECUTION_QUALITY_OPTIONS.map((v) => ({
                value: v,
                label: v,
              }))}
              value={executionQuality}
              onChange={setExecutionQuality}
            />
          </Field>
          <Field label="Emotions">
            <TagRow
              options={EMOTION_OPTIONS as unknown as string[]}
              selected={emotions}
              onToggle={(v) => toggle(emotions, v as EmotionTag, setEmotions)}
            />
          </Field>
          <Field label="Custom Tags">
            <TagRow options={[]} selected={customTags} onToggle={() => {}} />
            <AddCustomTagInput
              value={customTags}
              onChange={(v) => setCustomTags(v)}
            />
          </Field>
        </Section>

        <Section title="Notes">
          <TextArea
            rows={3}
            placeholder="Additional notes..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Section>

        {showFailureSection && (
          <Section title="Why did this trade fail?" tone="red">
            <TagRow
              options={FAILURE_REASON_OPTIONS as unknown as string[]}
              selected={failureReasons}
              onToggle={(v) =>
                toggle(failureReasons, v as FailureReasonTag, setFailureReasons)
              }
              tone="red"
            />
            <Field label="What should I have done instead?">
              <TextArea
                rows={2}
                placeholder="e.g. Another buy OB existed below in the same market structure leg..."
                value={whatShouldHaveDone}
                onChange={(e) => setWhatShouldHaveDone(e.target.value)}
              />
            </Field>
          </Section>
        )}

        <Section title="Would I take this trade again?">
          <Segmented
            options={WOULD_AGAIN.map((v) => ({ value: v, label: v }))}
            value={wouldTakeAgain}
            onChange={setWouldTakeAgain}
          />
        </Section>
      </div>
    </Sheet>
  );
}

function AddCustomTagInput({
  value,
  onChange,
}: {
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const [draft, setDraft] = useState("");
  function add() {
    const v = draft.trim();
    if (!v || value.includes(v)) return;
    onChange([...value, v]);
    setDraft("");
  }
  return (
    <div className="flex gap-2">
      <Input
        value={draft}
        placeholder="Add custom tag…"
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add();
          }
        }}
      />
      <Button variant="outline" size="sm" onClick={add}>
        Add
      </Button>
      {value.length > 0 && (
        <div className="flex items-center gap-1.5">
          {value.map((v) => (
            <Chip
              key={v}
              active
              onClick={() => onChange(value.filter((x) => x !== v))}
            >
              {v} ×
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
}

function Section({
  title,
  children,
  tone,
}: {
  title: string;
  children: React.ReactNode;
  tone?: "red";
}) {
  return (
    <div className="flex flex-col gap-3">
      <h3
        className={`text-[11px] font-semibold uppercase tracking-wide ${tone === "red" ? "text-red" : "text-muted"}`}
      >
        {title}
      </h3>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function TagRow({
  options,
  selected,
  onToggle,
  tone,
}: {
  options: string[];
  selected: string[];
  onToggle: (v: string) => void;
  tone?: "red";
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <Chip
          key={opt}
          active={selected.includes(opt)}
          tone={tone === "red" ? "red" : "default"}
          onClick={() => onToggle(opt)}
        >
          {opt}
        </Chip>
      ))}
    </div>
  );
}
