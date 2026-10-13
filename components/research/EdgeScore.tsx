"use client";

import { edgeScore } from "@/lib/research/engine";
import { Trade } from "@/types/trade";
import { cn } from "@/lib/utils";

export function EdgeScoreCard({ trades }: { trades: Trade[] }) {
  const score = edgeScore(trades);
  const tone =
    score.total >= 65
      ? "text-green"
      : score.total >= 50
        ? "text-accent"
        : score.total >= 35
          ? "text-amber"
          : "text-red";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-4">
        <div className="flex items-baseline gap-1.5">
          <span className={cn("text-3xl font-bold font-mono-num", tone)}>{score.total}</span>
          <span className="text-xs text-muted">/ 100</span>
        </div>
        <span
          className={cn(
            "h-8 w-8 rounded-lg flex items-center justify-center text-sm font-bold border",
            score.total >= 65
              ? "bg-green-soft border-green text-green"
              : score.total >= 50
                ? "bg-accent/10 border-accent text-accent"
                : score.total >= 35
                  ? "bg-amber/15 border-amber text-amber"
                  : "bg-red-soft border-red text-red"
          )}
        >
          {score.grade}
        </span>
        <p className="text-[11px] text-muted leading-relaxed">
          Transparent Edge Score — every component below is computed directly from your journal.
        </p>
      </div>
      <div className="flex flex-col gap-2.5">
        {score.components.map((c) => (
          <div key={c.label} className="flex items-center gap-3">
            <span className="w-28 shrink-0 text-xs text-muted">{c.label}</span>
            <div className="flex-1 h-2 bg-surface-2 rounded overflow-hidden">
              <div
                className={cn(
                  "h-full rounded",
                  c.score / c.max >= 0.75
                    ? "bg-green"
                    : c.score / c.max >= 0.5
                      ? "bg-accent"
                      : c.score / c.max >= 0.25
                        ? "bg-amber"
                        : "bg-red"
                )}
                style={{ width: `${(c.score / c.max) * 100}%` }}
              />
            </div>
            <span className="w-20 text-right font-mono-num text-[11px] text-muted">
              {c.score}/{c.max}
            </span>
            <span className="hidden lg:block w-40 text-right text-[11px] text-muted truncate">{c.note}</span>
          </div>
        ))}
      </div>
    </div>
  );
}