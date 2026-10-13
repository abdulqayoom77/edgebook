export type Direction = "BUY" | "SELL";

export type Session =
  | "Asia"
  | "London"
  | "New York"
  | "London/NY Overlap"
  | "Other";

/** Legacy result categories used for filtering / CSV compatibility. */
export type TradeResult = "TP" | "SL" | "BE" | "Manual";

/** How the trade was closed. */
export type TradeStatus =
  | "TP"
  | "SL"
  | "BE"
  | "Partial"
  | "Manual Exit"
  | "Cancelled";

export const TRADE_STATUSES: TradeStatus[] = [
  "TP",
  "SL",
  "BE",
  "Partial",
  "Manual Exit",
  "Cancelled",
];

/** What kind of entry this is — real vs. backtest categories. */
export type TradeCategory = "REAL" | "BACKTEST" | "PAPER" | "CHART_MARKUP";

export const TRADE_CATEGORIES: TradeCategory[] = [
  "REAL",
  "BACKTEST",
  "PAPER",
  "CHART_MARKUP",
];

export const TRADE_CATEGORY_LABELS: Record<TradeCategory, string> = {
  REAL: "Real Trade",
  BACKTEST: "Backtest",
  PAPER: "Paper Trade",
  CHART_MARKUP: "Chart Markup",
};

export type Bias = "Bullish" | "Bearish" | "Neutral";

export const BIAS_OPTIONS: Bias[] = ["Bullish", "Bearish", "Neutral"];

export type TradingBias = "Buy Side" | "Sell Side" | "No Trade";

export const TRADING_BIAS_OPTIONS: TradingBias[] = [
  "Buy Side",
  "Sell Side",
  "No Trade",
];

export type OBQuality = "Fresh" | "Mitigated" | "Re-tested" | "Invalidated";
export type StructureLocation = "Discount" | "Premium" | "Equilibrium";
export type MarketStructureLeg =
  | "New leg"
  | "Existing leg"
  | "End of leg"
  | "Unsure";
export type PresenceState = "Present" | "Absent" | "Unsure";
export type ChochState = "Present" | "Absent" | "Not required";
export type YesNo = "Yes" | "No";
export type HtfAlignment = "Aligned" | "Counter-trend" | "Neutral";
export type EntryQuality = "A+" | "A" | "B" | "C" | "Invalid";
export type WouldTakeAgain = "YES" | "NO" | "CONDITIONAL";

export const ENTRY_QUALITY_OPTIONS: EntryQuality[] = [
  "A+",
  "A",
  "B",
  "C",
  "Invalid",
];
export const WOULD_TAKE_AGAIN_OPTIONS: WouldTakeAgain[] = [
  "YES",
  "NO",
  "CONDITIONAL",
];

export type ExecutionQuality = "Perfect" | "Good" | "Average" | "Poor";
export const EXECUTION_QUALITY_OPTIONS: ExecutionQuality[] = [
  "Perfect",
  "Good",
  "Average",
  "Poor",
];

export type EmotionTag =
  | "Calm"
  | "Confident"
  | "Fearful"
  | "FOMO"
  | "Revenge"
  | "Hesitant"
  | "Impatient"
  | "Overconfident";

export const EMOTION_OPTIONS: EmotionTag[] = [
  "Calm",
  "Confident",
  "Fearful",
  "FOMO",
  "Revenge",
  "Hesitant",
  "Impatient",
  "Overconfident",
];

export type Timeframe = "1M" | "5M" | "15M" | "1H" | "4H" | "D1";

export const TIMEFRAME_OPTIONS: Timeframe[] = [
  "1M",
  "5M",
  "15M",
  "1H",
  "4H",
  "D1",
];

export const ORDER_BLOCK_OPTIONS = [
  "1H OB",
  "15M OB",
  "5M OB",
  "1M OB",
] as const;
export type OrderBlockTag = (typeof ORDER_BLOCK_OPTIONS)[number];

export const CONFIRMATION_OPTIONS = [
  "5M Close Above OB",
  "5M Close Below OB",
  "1M Close Above OB",
  "1M Close Below OB",
  "CHoCH",
  "BOS",
  "Displacement",
  "Retest",
] as const;
export type ConfirmationTag = (typeof CONFIRMATION_OPTIONS)[number];

export const LIQUIDITY_OPTIONS = [
  "Inducement",
  "Stop Hunt",
  "Liquidity Sweep",
  "Previous High",
  "Previous Low",
  "Equal Highs",
  "Equal Lows",
  "Session High",
  "Session Low",
] as const;
export type LiquidityTag = (typeof LIQUIDITY_OPTIONS)[number];

/** Extensible market-structure setup tags. Users can add their own via customTags. */
export const SETUP_TAG_OPTIONS = [
  "FVG",
  "Breaker",
  "Mitigation Block",
  "Premium",
  "Discount",
  "OTE",
  "Liquidity Sweep",
  "Inducement",
  "Displacement",
  "OB",
  "CHoCH",
  "BOS",
  "Equal Highs",
  "Equal Lows",
  "Raiders",
  "Judas Swing",
  "Power of 3",
] as const;
export type SetupTag = (typeof SETUP_TAG_OPTIONS)[number];

export const FAILURE_REASON_OPTIONS = [
  "No inducement",
  "Wrong OB",
  "Multiple OBs in same leg",
  "Entered too early",
  "Liquidity not taken",
  "Counter-trend",
  "Weak displacement",
  "No confirmation",
  "Poor structure",
  "HTF bias incorrect",
  "Entry too aggressive",
  "News",
  "Random / unclear",
  "Other",
] as const;
export type FailureReasonTag = (typeof FAILURE_REASON_OPTIONS)[number];

export interface Screenshot {
  id: string;
  label: "Before Entry" | "Entry" | "After Result";
  dataUrl: string;
}

export interface PartialExit {
  id: string;
  /** Price where this leg was closed. */
  price: number;
  /** Percentage of the position closed on this leg (0-100). */
  closedPct: number;
}

export interface Trade {
  id: string;
  backtestId: string;
  accountId: string | null;
  tradeNumber: number;

  symbol: string;
  instrumentId: string | null;
  assetClass:
    | "FOREX"
    | "METALS"
    | "CRYPTO"
    | "INDEX"
    | "STOCK"
    | "FUTURES"
    | "OTHER";

  date: string; // ISO date
  time: string; // HH:mm
  timezone: string;

  direction: Direction;

  entry: number;
  stopLoss: number;
  takeProfit: number;
  exitPrice: number | null;
  exitTime: string | null;

  riskAmount: number;
  positionSize: number | null;

  plannedRR: number;
  realizedRR: number;
  /** Maximum favorable movement in R, recorded manually or calculated from price data. */
  maxRR?: number | null;
  maxFavorablePrice?: number | null;
  maxRRRecordedAt?: string | null;

  /** Realized movement in price units (|exit - entry| dir-sign aware via R). */
  priceDistance: number;
  movementUnit: "pips" | "points" | "price" | "ticks" | "percent";

  pnl: number; // derived unless manually recorded
  pnlPercentage: number; // relative to equity before this trade
  rMultiple: number; // derived

  status: TradeStatus;
  /** Derived from status for backward-compatible filtering. */
  result: TradeResult;

  partialExits: PartialExit[];

  htfBias: Bias;
  ltfBias: Bias;
  tradingBias: TradingBias;

  htfTimeframe: string | null;
  ltfTimeframe: string | null;
  executionTimeframe: string | null;

  session: Session;

  strategyId: string | null;

  orderBlocks: OrderBlockTag[];
  confirmations: ConfirmationTag[];
  liquidityEvents: LiquidityTag[];
  setupTags: string[];
  customTags: string[];

  inducement: PresenceState | null;
  liquidityTaken: YesNo | null;
  choch: ChochState | null;
  bos: PresenceState | null;
  displacement: PresenceState | null;

  structureLocation: StructureLocation | null;
  marketStructureLeg: MarketStructureLeg | null;

  obQuality: OBQuality | null;
  htfAlignment: HtfAlignment | null;
  entryQuality: EntryQuality;

  executionQuality: ExecutionQuality | null;
  emotions: EmotionTag[];

  reasons: string[];
  failureReasons: FailureReasonTag[];
  whatShouldHaveDone: string;

  category: TradeCategory;
  isRealTrade: boolean; // derived: category === "REAL"
  isBacktestOnly: boolean;

  notes: string;
  wouldTakeAgain: WouldTakeAgain | null;

  screenshots: Screenshot[];

  setupScore: number | null;
  setupGrade: string | null;

  createdAt: string;
  updatedAt: string;
}

export type NewTrade = Omit<
  Trade,
  | "id"
  | "tradeNumber"
  | "createdAt"
  | "updatedAt"
  | "pnl"
  | "pnlPercentage"
  | "rMultiple"
  | "realizedRR"
  | "priceDistance"
  | "plannedRR"
  | "result"
  | "isRealTrade"
  | "isBacktestOnly"
> & {
  plannedRR?: number;
  realizedRR?: number;
  maxRR?: number | null;
  maxFavorablePrice?: number | null;
  maxRRRecordedAt?: string | null;
  result?: TradeResult;
  pnl?: number;
  manualPnl?: number | null;
  exitPrice?: number | null;
};
