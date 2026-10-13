import {
  Direction,
  PartialExit,
  TradeResult,
  TradeStatus,
} from "@/types/trade";
import { priceDistance } from "./pips";

export interface TradeGeometry {
  slDistance: number;
  tpDistance: number;
  slUnits: number;
  tpUnits: number;
  rr: number; // reward:risk ratio, e.g. 3 means 1:3
}

export function computeTradeGeometry(
  direction: Direction,
  entry: number,
  stopLoss: number,
  takeProfit: number,
  unitSize: number,
): TradeGeometry {
  const slDistance = priceDistance(entry, stopLoss);
  const tpDistance = priceDistance(entry, takeProfit);
  const rr = slDistance > 0 ? tpDistance / slDistance : 0;
  return {
    slDistance,
    tpDistance,
    slUnits: unitSize > 0 ? slDistance / unitSize : slDistance,
    tpUnits: unitSize > 0 ? tpDistance / unitSize : tpDistance,
    rr,
  };
}

export function directionSign(direction: Direction): 1 | -1 {
  return direction === "BUY" ? 1 : -1;
}

export function calculatePlannedRR(
  entry: number,
  stopLoss: number,
  takeProfit: number,
): number {
  const riskDistance = priceDistance(entry, stopLoss);
  return riskDistance > 0 ? priceDistance(entry, takeProfit) / riskDistance : 0;
}

export function calculateMaxRR(
  direction: Direction,
  entry: number,
  stopLoss: number,
  maxFavorablePrice: number,
): number | null {
  const riskDistance = priceDistance(entry, stopLoss);
  if (riskDistance <= 0 || !Number.isFinite(maxFavorablePrice)) return null;
  const favorableDistance =
    directionSign(direction) * (maxFavorablePrice - entry);
  return Math.max(0, favorableDistance / riskDistance);
}

export function calculatePotentialDifference(
  maxRR: number | null,
  realizedRR: number,
): number | null {
  return maxRR == null ? null : maxRR - realizedRR;
}

function legR(
  direction: Direction,
  entry: number,
  stopLoss: number,
  exitPrice: number,
): number {
  const slDistance = priceDistance(entry, stopLoss);
  if (slDistance <= 0) return 0;
  return (directionSign(direction) * (exitPrice - entry)) / slDistance;
}

export interface TradeDerivedInput {
  direction: Direction;
  entry: number;
  stopLoss: number;
  takeProfit: number;
  status: TradeStatus;
  riskAmount: number;
  manualPnl?: number | null;
  exitPrice?: number | null;
  partialExits?: PartialExit[];
}

export interface TradeDerived {
  plannedRR: number;
  realizedRR: number;
  priceDistance: number;
  pnl: number;
  rMultiple: number;
  result: TradeResult;
  effectiveExit: number;
}

/** Compute everything derivable from a trade's inputs. Centralized — never duplicated in UI. */
export function computeTradeDerived(input: TradeDerivedInput): TradeDerived {
  const { direction, entry, stopLoss, takeProfit, status, riskAmount } = input;
  const manualPnl = input.manualPnl ?? null;
  const partialExits = input.partialExits ?? [];

  const plannedRR = calculatePlannedRR(entry, stopLoss, takeProfit);

  const single = (
    exitPrice: number,
  ): { realized: number; pnl: number; result: TradeResult } => {
    const realized = legR(direction, entry, stopLoss, exitPrice);
    return { realized, pnl: realized * riskAmount, result: "Manual" };
  };

  let realized = 0;
  let pnl = 0;
  let result: TradeResult = "Manual";
  let effectiveExit = entry;

  switch (status) {
    case "TP": {
      realized = plannedRR;
      pnl = riskAmount * plannedRR;
      result = "TP";
      effectiveExit = takeProfit;
      break;
    }
    case "SL": {
      realized = -1;
      pnl = -riskAmount;
      result = "SL";
      effectiveExit = stopLoss;
      break;
    }
    case "BE": {
      realized = 0;
      pnl = 0;
      result = "BE";
      effectiveExit = entry;
      break;
    }
    case "Cancelled": {
      const v = manualPnl ?? 0;
      realized = riskAmount > 0 ? v / riskAmount : 0;
      pnl = v;
      effectiveExit = input.exitPrice ?? entry;
      break;
    }
    case "Manual Exit": {
      if (input.exitPrice != null && !Number.isNaN(input.exitPrice)) {
        const s = single(input.exitPrice);
        realized = s.realized;
        pnl = s.pnl;
        effectiveExit = input.exitPrice;
      } else {
        const v = manualPnl ?? 0;
        realized = riskAmount > 0 ? v / riskAmount : 0;
        pnl = v;
        effectiveExit = input.exitPrice ?? entry;
      }
      break;
    }
    case "Partial": {
      let closed = 0;
      if (
        partialExits.length === 0 &&
        input.exitPrice != null &&
        !Number.isNaN(input.exitPrice)
      ) {
        const s = single(input.exitPrice);
        realized = s.realized;
        pnl = s.pnl;
        effectiveExit = input.exitPrice;
        break;
      }
      for (const leg of partialExits) {
        const legValue =
          legR(direction, entry, stopLoss, leg.price) * (leg.closedPct / 100);
        realized += legValue;
        closed += leg.closedPct;
      }
      const remaining = Math.max(0, 100 - closed);
      if (remaining > 0) {
        if (input.exitPrice != null && !Number.isNaN(input.exitPrice)) {
          realized +=
            (remaining / 100) *
            legR(direction, entry, stopLoss, input.exitPrice);
          effectiveExit = input.exitPrice;
        } else {
          // Remaining leg closed at breakeven unless a TP/SL outcome was implied.
          effectiveExit = entry;
        }
      } else {
        effectiveExit = partialExits[partialExits.length - 1].price;
      }
      pnl = realized * riskAmount;
      result = "Manual";
      break;
    }
  }

  const priceDistanceValue = priceDistance(entry, effectiveExit);
  return {
    plannedRR,
    realizedRR: realized,
    priceDistance: priceDistanceValue,
    pnl,
    rMultiple: realized,
    result,
    effectiveExit,
  };
}

export function formatCurrency(value: number): string {
  const sign = value < 0 ? "-" : value > 0 ? "+" : "";
  return `${sign}$${Math.abs(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatR(value: number): string {
  const sign = value < 0 ? "" : "+";
  return `${sign}${value.toFixed(2)}R`;
}

export function formatNumber(value: number, places = 2): string {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  });
}

export function formatPercent(value: number): string {
  const sign = value < 0 ? "" : "+";
  return `${sign}${value.toFixed(2)}%`;
}
