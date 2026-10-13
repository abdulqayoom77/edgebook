import { RiskModel } from "./app";

export interface ScoreRule {
  id: string;
  label: string;
  points: number;
}

export interface StrategyTemplate {
  id: string;
  name: string;
  /** Legacy single-instrument binding; preferred to use allowedSymbols. */
  instrument: string | null;
  /** Empty = strategy applies to any instrument. */
  allowedSymbols: string[];

  htfBias: "Bullish" | "Bearish" | "Neutral" | null;
  ltfBias: "Bullish" | "Bearish" | "Neutral" | null;
  tradingBias: "Buy Side" | "Sell Side" | "No Trade" | null;

  defaultOrderBlocks: string[];
  defaultConfirmations: string[];
  defaultLiquidityEvents: string[];
  defaultSetupTags: string[];

  riskModel: RiskModel;
  riskAmount: number;
  riskPercent: number;
  defaultRR: number;

  scoreRules: ScoreRule[];

  createdAt: string;
  updatedAt: string;
}