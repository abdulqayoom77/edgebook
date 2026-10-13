/* eslint-disable @typescript-eslint/no-explicit-any */
import { V1State, STATE_VERSION, migrateV1ToV2 } from "@/lib/migration";

const STORAGE_KEY = "gold-journal:v2";
const LEGACY_STORAGE_KEY = "gold-journal:v1";

export interface PersistedState {
  trades: unknown[];
  backtests: unknown[];
  strategies: unknown[];
  instruments: unknown[];
  accounts: unknown[];
  journalEntries: unknown[];
  customTags: unknown[];
  favoriteInstruments: string[];
  recentInstruments: string[];
  settings: unknown;
}

function isV2(raw: any): boolean {
  return raw && raw.version === STATE_VERSION;
}

export function loadState(): PersistedState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isV2(parsed)) {
        return parsed;
      }
    }
  } catch {
    // fall through to legacy
  }

  // Migrate any v1 payload on first load so existing trades are never lost.
  try {
    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const v1 = JSON.parse(legacy) as V1State;
      const v2 = migrateV1ToV2(v1);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(v2));
      return v2;
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveState(state: PersistedState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STATE_VERSION, ...state }));
  } catch {
    // ignore quota errors
  }
}

export function clearState(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
  window.localStorage.removeItem(LEGACY_STORAGE_KEY);
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = row[h];
          const str = val == null ? "" : Array.isArray(val) ? val.join(";") : String(val);
          return `"${str.replace(/"/g, '""')}"`;
        })
        .join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}