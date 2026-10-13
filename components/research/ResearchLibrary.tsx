"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ResearchSnapshot, SavedResearchFilter } from "@/lib/research/types";
import { cn } from "@/lib/utils";

export function ResearchLibrary({
  savedFilters,
  snapshots,
  onSaveQuery,
  onLoadQuery,
  onDeleteQuery,
  onTakeSnapshot,
  onLoadSnapshot,
  onDeleteSnapshot,
}: {
  savedFilters: SavedResearchFilter[];
  snapshots: ResearchSnapshot[];
  onSaveQuery: (name: string) => void;
  onLoadQuery: (f: SavedResearchFilter) => void;
  onDeleteQuery: (id: string) => void;
  onTakeSnapshot: () => void;
  onLoadSnapshot: (s: ResearchSnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const saved = savedFilters.length > 0;
  const snap = snapshots.length > 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name this research query…"
          className="flex-1"
          onKeyDown={(e) => {
            if (e.key === "Enter" && name.trim()) {
              onSaveQuery(name.trim());
              setName("");
            }
          }}
        />
        <Button
          variant="primary"
          size="md"
          disabled={!name.trim()}
          onClick={() => {
            onSaveQuery(name.trim());
            setName("");
          }}
        >
          Save query
        </Button>
        <Button size="md" onClick={onTakeSnapshot}>
          Take snapshot
        </Button>
      </div>

      {saved && (
        <div className="flex flex-col">
          <span className="text-[10px] uppercase tracking-wide text-muted mb-1">Saved queries</span>
          {savedFilters.map((f) => (
            <div key={f.id} className="flex items-center gap-2 group">
              <button
                onClick={() => onLoadQuery(f)}
                className="flex-1 text-left text-xs px-2 py-1.5 rounded-md hover:bg-surface-2 text-foreground truncate"
              >
                {f.name}
                <span className="text-[10px] text-muted ml-2 truncate">{f.filter.symbols.length ? f.filter.symbols.join(", ") : "All instruments"}</span>
              </button>
              <button
                onClick={() => onDeleteQuery(f.id)}
                className="opacity-0 group-hover:opacity-100 text-[10px] text-red hover:text-red/80 px-1"
                aria-label={`Delete ${f.name}`}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {snap && (
        <div className="flex flex-col border-t border-border pt-3">
          <span className="text-[10px] uppercase tracking-wide text-muted mb-1">Snapshots</span>
          {snapshots.map((s) => (
            <div key={s.id} className="flex items-center gap-2 group">
              <button
                onClick={() => onLoadSnapshot(s)}
                className="flex-1 text-left text-xs px-2 py-1.5 rounded-md hover:bg-surface-2"
              >
                <span className="font-medium">{s.name}</span>
                <span className={cn("font-mono-num ml-2", s.summary.edgeScore >= 50 ? "text-green" : "text-red")}>
                  {s.summary.edgeScore}/100
                </span>
                <span className="text-muted text-[10px] ml-2">
                  {s.summary.totalTrades} trades · {s.summary.winRate.toFixed(0)}% WR · avg{" "}
                  {s.summary.avgR >= 0 ? "+" : ""}
                  {s.summary.avgR.toFixed(2)}R
                </span>
              </button>
              <button
                onClick={() => onDeleteSnapshot(s.id)}
                className="opacity-0 group-hover:opacity-100 text-[10px] text-red hover:text-red/80 px-1"
                aria-label={`Delete ${s.name}`}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}