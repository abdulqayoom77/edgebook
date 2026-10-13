import { Instrument, MovementUnit } from "@/types/instrument";
import { priceDistance } from "./pips";

export interface PositionSizeResult {
  amount: number;       // in lots or units (shares/coins)
  unitLabel: string;    // "lots", "shares", "oz", "units", "coins"
  lots: number | null;  // lot count when applicable
  configurable: boolean;
  detail: string;
}

/**
 * Compute position size from fixed dollar risk.
 *
 * Rules of thumb that are universally true (never invented per-broker specs):
 * - Stocks & spot crypto: 1 unit is worth $1 per $1 of price movement.
 * - Contract instruments (metals/forex/futures) require configured pointValue/pipValue
 *   + contractSize, otherwise we refuse to invent a contract spec.
 */
export function computePositionSize(
  instrument: Instrument,
  riskAmount: number,
  entry: number,
  stopLoss: number
): PositionSizeResult {
  const dist = priceDistance(entry, stopLoss);
  if (dist <= 0 || riskAmount <= 0) {
    return { amount: 0, unitLabel: "", lots: null, configurable: false, detail: "Enter entry, stop loss and risk first." };
  }

  if (instrument.assetClass === "STOCK") {
    const shares = riskAmount / dist;
    return { amount: shares, unitLabel: "shares", lots: null, configurable: true, detail: `${shares.toFixed(2)} shares` };
  }

  if (instrument.assetClass === "CRYPTO") {
    const units = riskAmount / dist;
    return { amount: units, unitLabel: "units", lots: null, configurable: true, detail: `${units.toFixed(4)} ${instrument.symbol}` };
  }

  const contractSize = instrument.contractSize;
  const pointValue = instrument.pointValue;
  const pipValue = instrument.pipValue;
  const pipSize = instrument.pipSize;

  if (pointValue && contractSize) {
    const lots = riskAmount / (dist * pointValue);
    return {
      amount: lots * contractSize,
      unitLabel: "units",
      lots,
      configurable: true,
      detail: `${lots.toFixed(2)} lots · ${(lots * contractSize).toFixed(2)} units`,
    };
  }

  if (pipValue && pipSize && contractSize) {
    const riskDistancePips = dist / pipSize;
    const valueAtRiskPerLot = riskDistancePips * pipValue;
    const lots = valueAtRiskPerLot > 0 ? riskAmount / valueAtRiskPerLot : 0;
    return {
      amount: lots * contractSize,
      unitLabel: "units",
      lots,
      configurable: true,
      detail: `${lots.toFixed(2)} lots · ${(lots * contractSize).toFixed(2)} units`,
    };
  }

  return {
    amount: 0,
    unitLabel: "",
    lots: null,
    configurable: false,
    detail: "Position size requires instrument contract/tick value configuration.",
  };
}

/**
 * Convert a price distance into display units for an instrument.
 * Returns { value, unit } where unit is e.g. "pips", "points".
 */
export function distanceInUnits(instrument: Instrument, distance: number): { value: number; unit: string } {
  switch (instrument.movementUnit) {
    case "pips":
      return instrument.pipSize ? { value: distance / instrument.pipSize, unit: "pips" } : { value: distance, unit: "price" };
    case "points":
      return { value: distance, unit: "points" };
    case "ticks":
      return instrument.pointSize ? { value: distance / instrument.pointSize, unit: "ticks" } : { value: distance, unit: "price" };
    case "percent":
      return { value: distance, unit: "%" };
    case "price":
    default:
      return { value: distance, unit: "price" };
  }
}

export function formatDistance(instrument: Instrument, distance: number): string {
  const { value, unit } = distanceInUnits(instrument, distance);
  const rounded = Math.round(value * 100) / 100;
  if (unit === "price") return `$${rounded.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  if (unit === "points") return `${rounded.toLocaleString(undefined, { maximumFractionDigits: 2 })} pts`;
  return `${rounded} ${unit}`;
}

export interface InstrumentValueInput {
  pipSize?: number | null;
  pointSize?: number | null;
  decimalPlaces?: number;
  movementUnit?: MovementUnit;
}

export function displayStep(instrument: Instrument): number | undefined {
  if (instrument.pointSize) return instrument.pointSize;
  if (instrument.decimalPlaces > 0) return 1 / Math.pow(10, instrument.decimalPlaces);
  return undefined;
}

export function instrumentTimezones(): string[] {
  return ["UTC", "America/New_York", "Europe/London", "Asia/Tokyo", "Asia/Singapore", "Australia/Sydney"];
}