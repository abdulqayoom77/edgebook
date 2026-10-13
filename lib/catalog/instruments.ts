import { AssetClass, Instrument, MovementUnit } from "@/types/instrument";

const now = new Date().toISOString();

interface CatalogEntry {
  symbol: string;
  name: string;
  assetClass: AssetClass;
  quoteCurrency: string;
  pipSize?: number | null;
  pointSize?: number | null;
  decimalPlaces?: number;
  contractSize?: number | null;
  pointValue?: number | null;
  pipValue?: number | null;
  movementUnit?: MovementUnit;
  favorite?: boolean;
}

export const CATALOG_ENTRIES: CatalogEntry[] = [
  // Metals
  { symbol: "XAUUSD", name: "Gold", assetClass: "METALS", quoteCurrency: "USD", pipSize: 0.1, pointSize: 0.01, decimalPlaces: 2, contractSize: 100, pointValue: 10, movementUnit: "pips", favorite: true },
  { symbol: "XAGUSD", name: "Silver", assetClass: "METALS", quoteCurrency: "USD", pipSize: 0.01, pointSize: 0.001, decimalPlaces: 3, contractSize: 5000, pointValue: 50, movementUnit: "pips" },
  // Forex majors
  { symbol: "EURUSD", name: "Euro / US Dollar", assetClass: "FOREX", quoteCurrency: "USD", pipSize: 0.0001, pointSize: 0.00001, decimalPlaces: 5, contractSize: 100000, movementUnit: "pips" },
  { symbol: "GBPUSD", name: "British Pound / US Dollar", assetClass: "FOREX", quoteCurrency: "USD", pipSize: 0.0001, pointSize: 0.00001, decimalPlaces: 5, contractSize: 100000, movementUnit: "pips" },
  { symbol: "USDJPY", name: "US Dollar / Japanese Yen", assetClass: "FOREX", quoteCurrency: "JPY", pipSize: 0.01, pointSize: 0.001, decimalPlaces: 3, contractSize: 100000, movementUnit: "pips" },
  { symbol: "AUDUSD", name: "Australian Dollar / US Dollar", assetClass: "FOREX", quoteCurrency: "USD", pipSize: 0.0001, pointSize: 0.00001, decimalPlaces: 5, contractSize: 100000, movementUnit: "pips" },
  { symbol: "USDCAD", name: "US Dollar / Canadian Dollar", assetClass: "FOREX", quoteCurrency: "CAD", pipSize: 0.0001, pointSize: 0.00001, decimalPlaces: 5, contractSize: 100000, movementUnit: "pips" },
  { symbol: "USDCHF", name: "US Dollar / Swiss Franc", assetClass: "FOREX", quoteCurrency: "CHF", pipSize: 0.0001, pointSize: 0.00001, decimalPlaces: 5, contractSize: 100000, movementUnit: "pips" },
  { symbol: "NZDUSD", name: "New Zealand Dollar / US Dollar", assetClass: "FOREX", quoteCurrency: "USD", pipSize: 0.0001, pointSize: 0.00001, decimalPlaces: 5, contractSize: 100000, movementUnit: "pips" },
  // Crypto
  { symbol: "BTCUSDT", name: "Bitcoin", assetClass: "CRYPTO", quoteCurrency: "USDT", pipSize: null, pointSize: 0.01, decimalPlaces: 2, movementUnit: "price", favorite: true },
  { symbol: "ETHUSDT", name: "Ethereum", assetClass: "CRYPTO", quoteCurrency: "USDT", pipSize: null, pointSize: 0.01, decimalPlaces: 2, movementUnit: "price" },
  { symbol: "SOLUSDT", name: "Solana", assetClass: "CRYPTO", quoteCurrency: "USDT", pipSize: null, pointSize: 0.001, decimalPlaces: 3, movementUnit: "price" },
  { symbol: "BNBUSDT", name: "BNB", assetClass: "CRYPTO", quoteCurrency: "USDT", pipSize: null, pointSize: 0.01, decimalPlaces: 2, movementUnit: "price" },
  { symbol: "XRPUSDT", name: "Ripple", assetClass: "CRYPTO", quoteCurrency: "USDT", pipSize: null, pointSize: 0.0001, decimalPlaces: 4, movementUnit: "price" },
  // Indices
  { symbol: "NAS100", name: "Nasdaq 100", assetClass: "INDEX", quoteCurrency: "USD", pipSize: null, pointSize: 0.1, decimalPlaces: 2, movementUnit: "points", favorite: true },
  { symbol: "US30", name: "Dow Jones 30", assetClass: "INDEX", quoteCurrency: "USD", pipSize: null, pointSize: 0.1, decimalPlaces: 2, movementUnit: "points" },
  { symbol: "SPX500", name: "S&P 500", assetClass: "INDEX", quoteCurrency: "USD", pipSize: null, pointSize: 0.1, decimalPlaces: 2, movementUnit: "points" },
  { symbol: "GER40", name: "DAX 40", assetClass: "INDEX", quoteCurrency: "EUR", pipSize: null, pointSize: 0.1, decimalPlaces: 2, movementUnit: "points" },
  { symbol: "UK100", name: "FTSE 100", assetClass: "INDEX", quoteCurrency: "GBP", pipSize: null, pointSize: 0.1, decimalPlaces: 2, movementUnit: "points" },
  // Stocks
  { symbol: "AAPL", name: "Apple Inc.", assetClass: "STOCK", quoteCurrency: "USD", pipSize: null, pointSize: 0.01, decimalPlaces: 2, movementUnit: "price", favorite: true },
  { symbol: "NVDA", name: "NVIDIA Corp.", assetClass: "STOCK", quoteCurrency: "USD", pipSize: null, pointSize: 0.01, decimalPlaces: 2, movementUnit: "price" },
  { symbol: "TSLA", name: "Tesla Inc.", assetClass: "STOCK", quoteCurrency: "USD", pipSize: null, pointSize: 0.01, decimalPlaces: 2, movementUnit: "price" },
  { symbol: "MSFT", name: "Microsoft Corp.", assetClass: "STOCK", quoteCurrency: "USD", pipSize: null, pointSize: 0.01, decimalPlaces: 2, movementUnit: "price" },
];

export function buildCatalogInstruments(): Instrument[] {
  return CATALOG_ENTRIES.map((c) => ({
    id: `inst-${c.symbol.toLowerCase()}`,
    symbol: c.symbol,
    name: c.name,
    assetClass: c.assetClass,
    quoteCurrency: c.quoteCurrency,
    pipSize: c.pipSize ?? null,
    pointSize: c.pointSize ?? null,
    decimalPlaces: c.decimalPlaces ?? 2,
    contractSize: c.contractSize ?? null,
    pointValue: c.pointValue ?? null,
    pipValue: c.pipValue ?? null,
    movementUnit: c.movementUnit ?? "price",
    defaultSessionTimezone: "UTC",
    active: true,
    favorite: c.favorite ?? false,
    createdAt: now,
    updatedAt: now,
  }));
}

const catalogBySymbol = new Map(
  CATALOG_ENTRIES.map((c) => [c.symbol.toUpperCase(), c])
);

export function inferAssetClass(symbol: string): AssetClass {
  const sym = symbol.toUpperCase();
  const known = catalogBySymbol.get(sym);
  if (known) return known.assetClass;

  if (sym.endsWith("USDT") || sym.endsWith("USDC") || sym.endsWith("BTC") || sym.endsWith("ETH")) {
    return "CRYPTO";
  }
  if (sym.includes("USD") || sym.includes("EUR") || sym.includes("JPY") || sym.includes("GBP") || sym.includes("CHF") || sym.includes("CAD") || sym.includes("AUD") || sym.includes("NZD")) {
    if (sym.startsWith("X")) return "METALS";
    return "FOREX";
  }
  if (sym === "XAUUSD" || sym === "XAGUSD" || sym.startsWith("X")) return "METALS";
  // Fallbacks
  if (/^[A-Z]{3}\d{0,3}$/.test(sym)) return "INDEX";
  if (/^[A-Z]{1,5}$/.test(sym)) return "STOCK";
  return "OTHER";
}

export function defaultInstrumentForSymbol(symbol: string): Instrument {
  const sym = symbol.toUpperCase();
  const known = catalogBySymbol.get(sym);
  const assetClass = known?.assetClass ?? inferAssetClass(sym);
  return {
    id: `inst-${sym.toLowerCase()}`,
    symbol: sym,
    name: known?.name ?? sym,
    assetClass,
    quoteCurrency: known?.quoteCurrency ?? (assetClass === "FOREX" ? sym.slice(3) || "USD" : "USD"),
    pipSize: known?.pipSize ?? null,
    pointSize: known?.pointSize ?? null,
    decimalPlaces: known?.decimalPlaces ?? 2,
    contractSize: known?.contractSize ?? null,
    pointValue: known?.pointValue ?? null,
    pipValue: known?.pipValue ?? null,
    movementUnit: known?.movementUnit ?? (assetClass === "INDEX" ? "points" : "price"),
    defaultSessionTimezone: "UTC",
    active: true,
    favorite: known?.favorite ?? false,
    createdAt: now,
    updatedAt: now,
  };
}