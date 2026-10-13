import { Direction, EntryQuality, ExecutionQuality, Session, Trade, TradeCategory } from "@/types/trade";
import { AssetClass } from "@/types/instrument";

export type SampleTone = "error" | "warn" | "ok" | "good";

export interface SampleStrength {
  n: number;
  label: "Very small" | "Small" | "Moderate" | "Large";
  tone: SampleTone;
  note: string;
}

/** Full statistical snapshot of a set of trades. All metrics are R-based so
 *  different instruments and risk sizes stay comparable. */
export interface SetAnalysis {
  trades: number;
  wins: number;
  losses: number;
  breakevens: number;
  winRate: number;
  avgWinR: number;
  avgLossR: number;
  avgR: number;
  medianR: number;
  stdDevR: number;
  bestR: number;
  worstR: number;
  netR: number;
  netPnl: number;
  /** Expected value per trade in R (identical to avgR). */
  expectancy: number;
  profitFactor: number;
  maxDrawdownR: number;
  maxRRRecorded: number;
  averageMaxRR: number | null;
  medianMaxRR: number | null;
  highestMaxRR: number | null;
  sample: SampleStrength;
}

export type ImpactVerdict = "Strongly positive" | "Positive" | "Little measurable" | "Negative" | "Insufficient data";

export interface ConditionImpact {
  usable: boolean;
  verdict: ImpactVerdict;
  tone: "positive" | "negative" | "neutral" | "muted";
  /** Present − absent, in R. */
  avgRDelta: number;
  winRateDelta: number;
  /** Net R with the condition minus net R without it, scaled per trade. */
  netRDelta: number;
}

export type ConditionGroup = "Structure" | "Liquidity" | "Confirmation" | "Bias" | "Context" | "Execution";

export interface ConditionSpec {
  id: string;
  label: string;
  group: ConditionGroup;
  presentLabel: string;
  absentLabel: string;
  test: (t: Trade) => boolean;
}

export interface ConditionRow {
  id: string;
  label: string;
  group: ConditionGroup;
  presentLabel: string;
  absentLabel: string;
  present: Trade[];
  absent: Trade[];
  presentAnalysis: SetAnalysis;
  absentAnalysis: SetAnalysis;
  impact: ConditionImpact;
}

export interface SegmentRow {
  key: string;
  label: string;
  analysis: SetAnalysis;
  trades: Trade[];
}

export interface CombinationRow {
  key: string;
  label: string;
  tags: string[];
  analysis: SetAnalysis;
  trades: Trade[];
}

export interface RDistributionRow {
  label: string;
  from: number;
  to: number;
  count: number;
}

export interface RollingPoint {
  index: number;
  date: string;
  value: number;
}

export interface EdgeScoreComponent {
  label: string;
  score: number;
  max: number;
  note: string;
}

export interface EdgeScore {
  total: number;
  grade: "S" | "A" | "B" | "C" | "D";
  components: EdgeScoreComponent[];
}

export type ResearchFilter = {
  dateFrom: string;
  dateTo: string;
  symbols: string[];
  assetClasses: AssetClass[];
  strategyIds: string[];
  directions: Direction[];
  sessions: Session[];
  executionTimeframes: string[];
  categories: TradeCategory[];
  entryQualities: EntryQuality[];
  executionQualities: ExecutionQuality[];
};

export interface SavedResearchFilter {
  id: string;
  name: string;
  createdAt: string;
  filter: ResearchFilter;
}

export interface SnapshotSummary {
  totalTrades: number;
  sample: string;
  winRate: number;
  avgR: number;
  netR: number;
  expectancy: number;
  profitFactor: number;
  maxDrawdownR: number;
  edgeScore: number;
  edgeGrade: string;
  topConditions: { label: string; trades: number; avgR: number; netR: number; winRate: number }[];
  topCombos: { label: string; trades: number; netR: number }[];
}

export interface ResearchSnapshot {
  id: string;
  name: string;
  createdAt: string;
  filter: ResearchFilter;
  summary: SnapshotSummary;
}