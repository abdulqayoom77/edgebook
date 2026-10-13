import { neon, NeonQueryFunction } from "@neondatabase/serverless";

const DATABASE_URL = process.env.DATABASE_URL;

type NeonDb = NeonQueryFunction<false, false>;

let cached: NeonDb | null = null;
let tableReady: Promise<void> | null = null;

export function getDb(): NeonDb {
  if (!DATABASE_URL) {
    throw new Error("DATABASE_URL is not set in the environment.");
  }
  if (!cached) cached = neon(DATABASE_URL);
  return cached;
}

export function initStateTable(): Promise<void> {
  if (!tableReady) {
    tableReady = getDb()`
      CREATE TABLE IF NOT EXISTS app_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        version INTEGER NOT NULL DEFAULT 2,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `.then(() => undefined);
  }
  return tableReady;
}

export interface AppStateRow {
  version: number;
  data: unknown;
  updatedAt: string;
}

type Row = Record<string, unknown>;

export async function fetchAppState(): Promise<AppStateRow | null> {
  await initStateTable();
  const rows = (await getDb()`
    SELECT version, data, updated_at FROM app_state WHERE id = 1
  `) as Row[];
  const row = rows[0];
  if (!row) return null;
  return {
    version: Number(row.version),
    data: row.data,
    updatedAt: new Date(row.updated_at as string).toISOString(),
  };
}

export async function upsertAppState(
  data: unknown,
  version: number
): Promise<AppStateRow> {
  await initStateTable();
  const rows = (await getDb()`
    INSERT INTO app_state (id, version, data, updated_at)
    VALUES (1, ${version}, ${JSON.stringify(data)}, now())
    ON CONFLICT (id) DO UPDATE
      SET version = excluded.version,
          data = excluded.data,
          updated_at = now()
    RETURNING version, data, updated_at
  `) as Row[];
  const row = rows[0];
  return {
    version: Number(row.version),
    data: row.data,
    updatedAt: new Date(row.updated_at as string).toISOString(),
  };
}

/** Quick connectivity check used by the dev health test. */
export async function pingDatabase(): Promise<boolean> {
  try {
    await initStateTable();
    const rows = (await getDb()`
      SELECT 1 AS ok
    `) as Row[];
    return rows[0]?.ok === 1;
  } catch {
    return false;
  }
}