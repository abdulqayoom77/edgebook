export type AssetClass = "FOREX" | "METALS" | "CRYPTO" | "INDEX" | "STOCK" | "FUTURES" | "OTHER";

export type MovementUnit = "pips" | "points" | "price" | "ticks" | "percent";

export interface Instrument {
  id: string;
  symbol: string;
  name: string;
  assetClass: AssetClass;
  quoteCurrency: string;
  /** Price movement per "pip" — user-defined convention (e.g. 0.1 for XAUUSD). */
  pipSize: number | null;
  /** Smallest price increment. */
  pointSize: number | null;
  decimalPlaces: number;
  /** Units per lot/contract. Null when unknown. */
  contractSize: number | null;
  /** $ value of a 1.0 price move per 1 lot/contract. Null when unknown. */
  pointValue: number | null;
  /** $ value of 1 pip per 1 lot/contract. Useful for forex with pip values. */
  pipValue: number | null;
  /** Preferred unit for displaying distance on this instrument. */
  movementUnit: MovementUnit;
  defaultSessionTimezone: string;
  active: boolean;
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export const ASSET_CLASSES: AssetClass[] = [
  "FOREX",
  "METALS",
  "CRYPTO",
  "INDEX",
  "STOCK",
  "FUTURES",
  "OTHER",
];

export const ASSET_CLASS_LABELS: Record<AssetClass, string> = {
  FOREX: "Forex",
  METALS: "Metals",
  CRYPTO: "Crypto",
  INDEX: "Indices",
  STOCK: "Stocks",
  FUTURES: "Futures",
  OTHER: "Other",
};

export const MOVEMENT_UNIT_LABELS: Record<MovementUnit, string> = {
  pips: "pips",
  points: "points",
  price: "price movement",
  ticks: "ticks",
  percent: "%",
};