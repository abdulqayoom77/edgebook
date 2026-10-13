"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { Sidebar } from "@/components/layout/Sidebar";
import { AddTradeForm } from "@/components/journal/AddTradeForm";
import { useJournalStore } from "@/lib/store";
import { useUIStore } from "@/lib/store/ui";
import { startBackgroundSync } from "@/lib/sync/remote";
import { DEMO_MODE } from "@/lib/demo";
import { cn } from "@/lib/utils";

const SYNC_LABELS = {
  idle: "Saved",
  syncing: "Syncing…",
  offline: "Offline — local only",
  error: "Sync error",
} as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hydrate = useJournalStore((s) => s.hydrate);
  const hydrated = useJournalStore((s) => s.hydrated);
  const syncStatus = useJournalStore((s) => s.syncStatus);
  const openAddTrade = useUIStore((s) => s.openAddTrade);
  const addTradeOpen = useUIStore((s) => s.addTradeOpen);
  const closeAddTrade = useUIStore((s) => s.closeAddTrade);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    const stop = startBackgroundSync();
    return stop;
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isTyping = tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable;
      if (isTyping) return;
      if (e.key.toLowerCase() === "n" && !addTradeOpen) {
        e.preventDefault();
        openAddTrade();
      }
      if (e.key === "Escape" && addTradeOpen) {
        closeAddTrade();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [addTradeOpen, openAddTrade, closeAddTrade]);

  // The marketing landing page renders without the app chrome or store.
  if (pathname === "/") return <>{children}</>;

  if (!hydrated) {
    return (
      <div className="flex min-h-screen">
        <div className="w-56 max-md:w-14 shrink-0 border-r border-border bg-surface" />
        <div className="flex-1 p-6 flex flex-col gap-6">
          <div className="skeleton h-8 w-48" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton h-24" />
            ))}
          </div>
          <div className="skeleton h-72" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 min-w-0 flex flex-col">
        {DEMO_MODE && <DemoBanner />}
        {children}
      </main>
      {!DEMO_MODE && <SyncIndicator status={syncStatus} />}
      <AddTradeForm />
      <CommandPalette />
    </div>
  );
}

function SyncIndicator({ status }: { status: keyof typeof SYNC_LABELS }) {
  return (
    <div
      data-sync-status={status}
      className={cn(
        "fixed bottom-3 right-3 z-50 flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium",
        status === "idle" && "border-border bg-surface text-muted",
        status === "syncing" && "border-accent/40 bg-accent/10 text-accent",
        status === "offline" && "border-amber/40 bg-amber/10 text-amber",
        status === "error" && "border-red/40 bg-red/10 text-red"
      )}
      title="Data syncs to your Postgres database when configured (DATABASE_URL)."
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          status === "idle" && "bg-green",
          status === "syncing" && "bg-accent animate-pulse",
          status === "offline" && "bg-amber",
          status === "error" && "bg-red"
        )}
      />
      {SYNC_LABELS[status]}
    </div>
  );
}
function DemoBanner() {
  return (
    <div className="shrink-0 flex items-center justify-center gap-2 border-b border-accent/30 bg-accent/10 px-3 py-1.5 text-[11px] text-foreground">
      <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-foreground">DEMO</span>
      <span className="text-muted">Sample data for illustration. Changes reset when you refresh.</span>
      <button onClick={() => window.location.reload()} className="font-medium text-accent hover:underline">
        Reset demo
      </button>
    </div>
  );
}
