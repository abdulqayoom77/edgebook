// Node environment shims so client-persisted stores can be imported and tested.
// Kept minimal: no `window` is defined, so store sync calls exit early.

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

// Vite does not load `.env.local` in test mode; load it for the live-DB spec.
const envLocal = resolve(process.cwd(), ".env.local");
if (!process.env.DATABASE_URL && existsSync(envLocal)) {
  for (const line of readFileSync(envLocal, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let value = m[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[m[1]] === undefined) process.env[m[1]] = value;
  }
}

const memory = new Map<string, string>();

Object.defineProperty(globalThis, "localStorage", {
  value: {
    get length() {
      return memory.size;
    },
    key: (index: number) => Array.from(memory.keys())[index] ?? null,
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memory.set(key, String(value));
    },
    removeItem: (key: string) => {
      memory.delete(key);
    },
    clear: () => {
      memory.clear();
    },
  },
  configurable: true,
});