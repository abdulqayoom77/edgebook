export type RiskModel = "FIXED" | "PERCENT" | "CUSTOM";

export const RISK_MODELS: RiskModel[] = ["FIXED", "PERCENT", "CUSTOM"];

export const RISK_MODEL_LABELS: Record<RiskModel, string> = {
  FIXED: "Fixed $",
  PERCENT: "Risk %",
  CUSTOM: "Custom",
};

export interface AppSettings {
  accountSize: number;
  riskPerTrade: number;
  riskModel: RiskModel;
  riskPercent: number;
  /** Legacy fallback conventions (XAUUSD). Superseded by per-instrument config. */
  pipSize: number;
  pointSize: number;
  activeBacktestId: string | null;
  defaultAccountId: string | null;
}