"use client";

import { useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { TradeTable } from "@/components/trades/TradeTable";
import { TradeDetail } from "@/components/trades/TradeDetail";
import { Trade } from "@/types/trade";
import { SampleBadge } from "./SampleBadge";
import { analyzeSet } from "@/lib/research/engine";
import { formatR } from "@/lib/calculations/trade";

export interface Drilldown {
  title: string;
  trades: Trade[];
}

export function ResearchDrilldown({ drilldown, onClose }: { drilldown: Drilldown | null; onClose: () => void }) {
  const [selected, setSelected] = useState<Trade | null>(null);

  return (
    <>
      <Sheet open={drilldown !== null} onClose={onClose} title={drilldown?.title ?? "Trades"} widthClass="max-w-3xl">
        {drilldown && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 flex-wrap">
              <SampleBadge sample={analyzeSet(drilldown.trades).sample} size="md" />
              <span className="text-xs text-muted font-mono-num">
                {drilldown.trades.length} trades ·{" "}
                <span className={analyzeSet(drilldown.trades).netR >= 0 ? "text-green" : "text-red"}>
                  {formatR(analyzeSet(drilldown.trades).netR)} net
                </span>
              </span>
            </div>
            <TradeTable trades={drilldown.trades} onSelect={setSelected} compact />
          </div>
        )}
      </Sheet>
      <TradeDetail trade={selected} onClose={() => setSelected(null)} />
    </>
  );
}