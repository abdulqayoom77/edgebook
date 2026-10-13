import { describe, expect, it } from "vitest";
import { fetchAppState, getDb, initStateTable, upsertAppState } from "@/lib/db";

const DATABASE_URL = process.env.DATABASE_URL;

const describeWithDb = DATABASE_URL ? describe : describe.skip;

type Row = Record<string, unknown>;

describeWithDb("live PostgreSQL connectivity", () => {
  it("creates app_state and round-trips JSONB through lib/db", async () => {
    await initStateTable();

    // Exercise the production read/write path, but never clobber real data:
    // only probe when the app_state row is empty, then clean up.
    const before = await fetchAppState();
    if (before == null) {
      const probe = { probe: { n: 1 } };
      const written = await upsertAppState(probe, 2);
      expect(typeof written.updatedAt).toBe("string");
      const fetched = await fetchAppState();
      expect(fetched?.data).toEqual(probe);
      await getDb()`DELETE FROM app_state WHERE id = 1`;
    }

    // Raw JSONB round trip (neon returns JSONB as a parsed object).
    const db = getDb();
    await db`DROP TABLE IF EXISTS _connectivity_check CASCADE`;
    await db`CREATE TABLE _connectivity_check (id INTEGER PRIMARY KEY, payload JSONB NOT NULL)`;
    const payload = { hello: "journal", trades: 1 };
    await db`INSERT INTO _connectivity_check (id, payload) VALUES (1, ${JSON.stringify(payload)})`;
    const rows = (await db`SELECT payload FROM _connectivity_check WHERE id = 1`) as Row[];
    expect(rows[0].payload).toEqual(payload);
    await db`DROP TABLE IF EXISTS _connectivity_check CASCADE`;
  });
});