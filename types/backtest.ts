import { RiskModel } from "./app";
import { AssetClass } from "./instrument";

export interface BacktestSession {
  id: string;
  name: string;
  symbol: string;
  instrumentId: string | null;
  assetClass: AssetClass;
  /** Legacy display string (e.g. "XAUUSD") kept for compatibility. */
  instrument: string;
  month: string; // e.g. "September 2025"
  startDate: string;
  endDate: string;
  startingBalance: number;
  riskModel: RiskModel;
  riskPerTrade: number;
  riskPercent: number;
  strategyId: string | null;
  timezone: string;
  accountId: string | null;
  /** Legacy pip/point conventions. */
  pipSize: number;
  pointSize: number;
  createdAt: string;
  updatedAt: string;
}