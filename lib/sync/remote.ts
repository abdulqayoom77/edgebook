import type { PersistedJournalData } from "@/lib/store";
import type { ResearchSnapshot, SavedResearchFilter } from "@/lib/research/types";

export type SyncStatus = "idle" | "syncing" | "offline" | "error";

export interface ResearchSyncSlice {
  savedFilters: SavedResearchFilter[];
  snapshots: ResearchSnapshot[];
}

/** The complete application state synced to the server (journal + research stores). */
export interface SyncSnapshot {
  journal: PersistedJournalData;
  research: ResearchSyncSlice;
}

export type SyncSource = {
  /** Read the current in-memory snapshot (journal + research). */
  read: () => SyncSnapshot;
  /** Adopt a server snapshot into local stores and localStorage. */
  write: (snapshot: SyncSnapshot) => void;
  /** Last local mutation timestamp (monotonic, ISO string). */
  getLocalUpdatedAt: () => string | null;
  setLocalUpdatedAt: (ts: string) => void;
  setStatus: (status: SyncStatus, error?: string | null, lastSyncedAt?: string | null) => void;
};

let source: SyncSource | null = null;

export function registerSyncSource(next: SyncSource): void {
  source = next;
}

export function isSyncConfigured(): boolean {
  return source != null;
}

const SYNC_DISABLED = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

const PUSH_DEBOUNCE_MS = 700;

let pushTimer: ReturnType<typeof setTimeout> | null = null;
let pushing = false;
let queuedAfterPush = false;

function setStatus(status: SyncStatus, error?: string | null, lastSyncedAt?: string | null) {
  source?.setStatus(status, error ?? null, lastSyncedAt ?? null);
}

function isOfflineError(err: unknown): boolean {
  return err instanceof TypeError;
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/** Mark the local state as mutated and schedule a debounced server push. */
export function schedulePush(): void {
  if (SYNC_DISABLED) return;
  if (typeof window === "undefined") return;
  source?.setLocalUpdatedAt(new Date().toISOString());
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    void pushLocal();
  }, PUSH_DEBOUNCE_MS);
}

/** Push the current snapshot to the server immediately. Returns success. */
export async function pushLocal(): Promise<boolean> {
  if (SYNC_DISABLED) return false;
  if (typeof window === "undefined") return false;
  if (!source) return false;
  if (pushing) {
    queuedAfterPush = true;
    return false;
  }
  pushing = true;
  setStatus("syncing");
  try {
    const snapshot = source.read();
    const res = await fetch("/api/state", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: snapshot }),
    });
    if (!res.ok) {
      throw new Error(`Server rejected sync (HTTP ${res.status}).`);
    }
    const json = await res.json();
    const updatedAt =
      typeof json?.updatedAt === "string" ? json.updatedAt : new Date().toISOString();
    source.setLocalUpdatedAt(updatedAt);
    setStatus("idle", null, updatedAt);
    return true;
  } catch (err) {
    setStatus(isOfflineError(err) ? "offline" : "error", errorMessage(err));
    return false;
  } finally {
    pushing = false;
    if (queuedAfterPush) {
      queuedAfterPush = false;
      schedulePush();
    }
  }
}

/** Pull remote state and reconcile with local: newest writer wins. */
export async function syncFromServer(): Promise<void> {
  if (SYNC_DISABLED) return;
  if (typeof window === "undefined") return;
  if (!source) return;
  if (pushing) {
    queuedAfterPush = true;
    return;
  }
  setStatus("syncing");
  try {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`Server unreachable (HTTP ${res.status}).`);
    }
    const json = await res.json();
    if (!json || json.data == null) {
      // No remote state yet — seed the server with local (already-debounced) state.
      setStatus("idle");
      schedulePush();
      return;
    }
    const remoteTs: string = json.updatedAt;
    const localTs = source.getLocalUpdatedAt();
    if (!localTs || remoteTs > localTs) {
      source.write(json.data);
      source.setLocalUpdatedAt(remoteTs);
      setStatus("idle", null, remoteTs);
    } else {
      // Local is ahead — push it so the server never goes stale.
      await pushLocal();
    }
  } catch (err) {
    setStatus(isOfflineError(err) ? "offline" : "error", errorMessage(err));
  }
}

/** Pull remote state on focus / visibility change so multi-tab edits converge. */
export function startBackgroundSync(): () => void {
  if (typeof window === "undefined") return () => {};
  const onVisible = () => {
    if (document.visibilityState === "visible") void syncFromServer();
  };
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("focus", onVisible);
  return () => {
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("focus", onVisible);
  };
}