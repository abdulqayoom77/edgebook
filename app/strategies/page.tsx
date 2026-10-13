"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { useJournalStore } from "@/lib/store";
import { DEFAULT_SCORE_RULES } from "@/lib/calculations/grading";
import { StrategyTemplate } from "@/types/strategy";

export default function StrategiesPage() {
  const strategies = useJournalStore((s) => s.strategies);
  const addStrategy = useJournalStore((s) => s.addStrategy);
  const updateStrategy = useJournalStore((s) => s.updateStrategy);
  const deleteStrategy = useJournalStore((s) => s.deleteStrategy);

  function handleCreate() {
    addStrategy({
      name: "New Strategy",
      instrument: "XAUUSD",
      allowedSymbols: ["XAUUSD"],
      htfBias: null,
      ltfBias: null,
      tradingBias: null,
      defaultOrderBlocks: [],
      defaultConfirmations: [],
      defaultLiquidityEvents: [],
      defaultSetupTags: [],
      riskModel: "FIXED",
      riskAmount: 25,
      riskPercent: 0,
      defaultRR: 3,
      scoreRules: DEFAULT_SCORE_RULES,
    });
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Strategies"
        subtitle="Reusable templates that pre-fill trade fields for speed"
        actions={<Button variant="primary" onClick={handleCreate}>+ New Strategy</Button>}
      />
      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
        {strategies.length === 0 && (
          <div className="text-center text-muted py-16 text-sm">No strategy templates yet.</div>
        )}
        {strategies.map((s) => (
          <StrategyCard key={s.id} strategy={s} onUpdate={updateStrategy} onDelete={deleteStrategy} />
        ))}
      </div>
    </div>
  );
}

function StrategyCard({
  strategy,
  onUpdate,
  onDelete,
}: {
  strategy: StrategyTemplate;
  onUpdate: (id: string, input: Partial<StrategyTemplate>) => void;
  onDelete: (id: string) => void;
}) {
  const [name, setName] = useState(strategy.name);
  const [risk, setRisk] = useState(String(strategy.riskAmount));
  const [rr, setRr] = useState(String(strategy.defaultRR));

  function save() {
    onUpdate(strategy.id, {
      name,
      riskAmount: parseFloat(risk) || strategy.riskAmount,
      defaultRR: parseFloat(rr) || strategy.defaultRR,
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{strategy.instrument}</CardTitle>
        <Button variant="danger" size="sm" onClick={() => onDelete(strategy.id)}>Delete</Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} onBlur={save} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Risk ($)</Label>
            <Input value={risk} onChange={(e) => setRisk(e.target.value)} onBlur={save} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Default RR (1:X)</Label>
            <Input value={rr} onChange={(e) => setRr(e.target.value)} onBlur={save} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 text-xs">
          <div>
            <div className="text-muted mb-1">HTF / LTF / Bias</div>
            <div>{strategy.htfBias ?? "—"} / {strategy.ltfBias ?? "—"} / {strategy.tradingBias ?? "—"}</div>
          </div>
          <div>
            <div className="text-muted mb-1">Default Order Blocks</div>
            <div>{strategy.defaultOrderBlocks.join(", ") || "—"}</div>
          </div>
          <div>
            <div className="text-muted mb-1">Default Liquidity</div>
            <div>{strategy.defaultLiquidityEvents.join(", ") || "—"}</div>
          </div>
        </div>

        <div>
          <div className="text-[11px] uppercase tracking-wide text-muted mb-2">Setup Score Rules</div>
          <table className="w-full text-xs">
            <tbody>
              {strategy.scoreRules.map((r) => (
                <tr key={r.id} className="border-b border-border/60">
                  <td className="py-1.5 text-foreground">{r.label}</td>
                  <td className="py-1.5 text-right font-mono-num text-muted">+{r.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
