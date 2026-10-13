import { RiskModel } from "./app";

export interface Account {
  id: string;
  name: string;
  startingBalance: number;
  currency: string;
  timezone: string;
  riskModel: RiskModel;
  riskPerTrade: number;
  riskPercent: number;
  dailyLossLimit: number | null;
  maxDrawdownPct: number | null;
  createdAt: string;
  updatedAt: string;
}