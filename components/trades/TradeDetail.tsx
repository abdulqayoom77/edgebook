"use client";

import { Trade } from "@/types/trade";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { formatCurrency, formatR } from "@/lib/calculations/trade";
import { useUIStore } from "@/lib/store/ui";
import { cn } from "@/lib/utils";

function Row({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: React.ReactNode;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-muted">{label}</span>
      <span className={cn("font-medium font-mono-num", valueClass)}>
        {value}
      </span>
    </div>
  );
}

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t border-border pt-3 mt-3 first:border-t-0 first:mt-0 first:pt-0">
      <h4 className="text-[11px] font-semibold uppercase tracking-wide text-muted mb-1.5">
        {title}
      </h4>
      {children}
    </div>
  );
}

function TagList({ items }: { items: string[] }) {
  if (items.length === 0)
    return <span className="text-muted text-xs">None</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((i) => (
        <span
          key={i}
          className="text-xs bg-surface-2 border border-border rounded px-2 py-0.5"
        >
          {i}
        </span>
      ))}
    </div>
  );
}

export function TradeDetail({
  trade,
  onClose,
}: {
  trade: Trade | null;
  onClose: () => void;
}) {
  const openEditTrade = useUIStore((s) => s.openEditTrade);

  return (
    <Sheet
      open={!!trade}
      onClose={onClose}
      title={trade ? `Trade #${trade.tradeNumber}` : ""}
      widthClass="max-w-lg"
    >
      {trade && (
        <div className="flex flex-col gap-1 text-sm">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="text-lg font-semibold">{trade.symbol}</div>
              <div className="text-muted text-xs">
                {trade.date} · {trade.time} · {trade.session}
              </div>
            </div>
            <span
              className={cn(
                "px-2.5 py-1 rounded text-xs font-bold",
                trade.direction === "BUY"
                  ? "bg-green-soft text-green"
                  : "bg-red-soft text-red",
              )}
            >
              {trade.direction}
            </span>
          </div>

          {!trade.isRealTrade && (
            <div className="text-xs bg-amber/10 border border-amber text-amber rounded px-2 py-1 mb-2 w-fit">
              Backtest Only / Chart Markup
            </div>
          )}

          <DetailSection title="Trade">
            <Row label="Entry" value={trade.entry} />
            <Row label="Stop Loss" value={trade.stopLoss} />
            <Row label="Take Profit" value={trade.takeProfit} />
            <Row
              label="Risk"
              value={`$${trade.riskAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            />
            <Row label="Result" value={trade.result} />
            <Row
              label="P&L"
              value={formatCurrency(trade.pnl)}
              valueClass={trade.pnl >= 0 ? "text-green" : "text-red"}
            />
            <Row
              label="R"
              value={formatR(trade.rMultiple)}
              valueClass={trade.rMultiple >= 0 ? "text-green" : "text-red"}
            />
            <Row label="Planned RR" value={`1:${trade.plannedRR.toFixed(2)}`} />
            <Row
              label="Executed RR"
              value={`${trade.realizedRR.toFixed(2)}R`}
              valueClass={trade.realizedRR >= 0 ? "text-green" : "text-red"}
            />
            <Row
              label="Maximum RR"
              value={
                trade.maxRR == null
                  ? "Not recorded"
                  : `${trade.maxRR.toFixed(2)}R`
              }
            />
            {trade.maxRR != null && (
              <Row
                label="Potential Difference"
                value={`${trade.maxRR - trade.realizedRR >= 0 ? "+" : ""}${(trade.maxRR - trade.realizedRR).toFixed(2)}R`}
              />
            )}
          </DetailSection>

          <DetailSection title="Market Context">
            <Row label="1H Bias" value={trade.htfBias} />
            <Row label="15M Bias" value={trade.ltfBias} />
            <Row label="Trading Bias" value={trade.tradingBias} />
          </DetailSection>

          <DetailSection title="Setup">
            <TagList
              items={[
                ...trade.orderBlocks,
                ...trade.confirmations,
                ...trade.liquidityEvents,
              ]}
            />
          </DetailSection>

          <DetailSection title="Validation">
            <Row label="Liquidity Taken" value={trade.liquidityTaken ?? "—"} />
            <Row label="Inducement" value={trade.inducement ?? "—"} />
            <Row label="HTF Alignment" value={trade.htfAlignment ?? "—"} />
            <Row label="CHoCH" value={trade.choch ?? "—"} />
            <Row label="OB Quality" value={trade.obQuality ?? "—"} />
            <Row
              label="Structure Location"
              value={trade.structureLocation ?? "—"}
            />
            <Row label="Entry Quality" value={trade.entryQuality} />
          </DetailSection>

          {trade.failureReasons.length > 0 && (
            <DetailSection title="Why It Failed">
              <TagList items={trade.failureReasons} />
              {trade.whatShouldHaveDone && (
                <p className="text-xs text-muted mt-2 leading-relaxed">
                  {trade.whatShouldHaveDone}
                </p>
              )}
            </DetailSection>
          )}

          {trade.wouldTakeAgain && (
            <DetailSection title="Would Take Again">
              <span
                className={cn(
                  "text-xs font-semibold px-2 py-0.5 rounded",
                  trade.wouldTakeAgain === "YES" && "bg-green-soft text-green",
                  trade.wouldTakeAgain === "NO" && "bg-red-soft text-red",
                  trade.wouldTakeAgain === "CONDITIONAL" &&
                    "bg-amber/10 text-amber",
                )}
              >
                {trade.wouldTakeAgain}
              </span>
            </DetailSection>
          )}

          {trade.notes && (
            <DetailSection title="Notes">
              <p className="text-xs text-muted leading-relaxed">
                {trade.notes}
              </p>
            </DetailSection>
          )}

          <div className="pt-4 mt-2">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => openEditTrade(trade.id)}
            >
              Edit Trade
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
