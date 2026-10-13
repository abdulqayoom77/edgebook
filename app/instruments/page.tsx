"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { AssetBadge } from "@/components/ui/InstrumentSelect";
import { useJournalStore } from "@/lib/store";
import { Instrument, ASSET_CLASS_LABELS } from "@/types/instrument";
import { computeAssetPerformance } from "@/lib/calculations/analysis";
import { formatR } from "@/lib/calculations/trade";
import { defaultInstrumentForSymbol } from "@/lib/catalog/instruments";
import { cn } from "@/lib/utils";

export default function InstrumentsPage() {
  const instruments = useJournalStore((s) => s.instruments);
  const addInstrument = useJournalStore((s) => s.addInstrument);
  const updateInstrument = useJournalStore((s) => s.updateInstrument);
  const deleteInstrument = useJournalStore((s) => s.deleteInstrument);
  const toggleFavorite = useJournalStore((s) => s.toggleFavorite);
  const favoriteInstruments = useJournalStore((s) => s.favoriteInstruments);
  const trades = useJournalStore((s) => s.trades);

  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [newSymbol, setNewSymbol] = useState("");

  const performance = useMemo(() => computeAssetPerformance(trades), [trades]);

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase();
    const list = q
      ? instruments.filter((i) => i.symbol.toUpperCase().includes(q) || i.name.toUpperCase().includes(q))
      : instruments;
    return [...list].sort((a, b) => {
      const fa = favoriteInstruments.includes(a.symbol) ? 0 : 1;
      const fb = favoriteInstruments.includes(b.symbol) ? 0 : 1;
      return fa - fb || a.assetClass.localeCompare(b.assetClass) || a.symbol.localeCompare(b.symbol);
    });
  }, [instruments, query, favoriteInstruments]);

  function handleAdd() {
    const symbol = newSymbol.trim().toUpperCase();
    if (!symbol) return;
    addInstrument(defaultInstrumentForSymbol(symbol));
    setNewSymbol("");
    setAdding(false);
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Instruments"
        subtitle={`${instruments.length} instruments in your catalog`}
        actions={
          <Button variant="primary" onClick={() => setAdding(true)}>
            + Add Instrument
          </Button>
        }
      />
      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Input placeholder="Search symbol or name…" value={query} onChange={(e) => setQuery(e.target.value)} className="w-64" />
        </div>

        {adding && (
          <Card>
            <div className="p-4 flex flex-col gap-2">
              <Label>Symbol (e.g. SILVER, ETHUSDT, MYSTOCK)</Label>
              <div className="flex gap-2">
                <Input value={newSymbol} onChange={(e) => setNewSymbol(e.target.value)} placeholder="SYMBOL" className="w-64" />
                <Button variant="primary" onClick={handleAdd}>Add</Button>
                <Button variant="outline" onClick={() => setAdding(false)}>Cancel</Button>
              </div>
              <p className="text-[11px] text-muted">Asset class, pip/point and movement unit are inferred from a built-in catalog (gold, forex majors, crypto, indices) and can be edited below.</p>
            </div>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {filtered.map((inst) => {
            const perf = performance.find((p) => p.label === inst.symbol);
            const fav = favoriteInstruments.includes(inst.symbol);
            return (
              <InstrumentCard
                key={inst.id}
                instrument={inst}
                favorite={fav}
                perf={perf}
                onToggleFavorite={() => toggleFavorite(inst.symbol)}
                onUpdate={(patch) => updateInstrument(inst.id, patch)}
                onDelete={() => deleteInstrument(inst.id)}
              />
            );
          })}
          {filtered.length === 0 && (
            <div className="text-center text-muted py-16 text-sm col-span-full">No instruments match your search.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function InstrumentCard({
  instrument,
  favorite,
  perf,
  onToggleFavorite,
  onUpdate,
  onDelete,
}: {
  instrument: Instrument;
  favorite: boolean;
  perf?: { trades: number; netR: number; winRate: number; netPnl: number };
  onToggleFavorite: () => void;
  onUpdate: (patch: Partial<Instrument>) => void;
  onDelete: () => void;
}) {
  const [pipSize, setPipSize] = useState(instrument.pipSize != null ? String(instrument.pipSize) : "");
  const [pointSize, setPointSize] = useState(instrument.pointSize != null ? String(instrument.pointSize) : "");
  const [decimalPlaces, setDecimalPlaces] = useState(String(instrument.decimalPlaces));
  const [movementUnit, setMovementUnit] = useState(instrument.movementUnit);

  function save() {
    onUpdate({
      pipSize: pipSize === "" ? null : parseFloat(pipSize) || instrument.pipSize,
      pointSize: pointSize === "" ? null : parseFloat(pointSize) || instrument.pointSize,
      decimalPlaces: Math.max(0, parseInt(decimalPlaces, 10) || instrument.decimalPlaces),
      movementUnit,
    });
  }

  return (
    <Card>
      <div className="p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <AssetBadge instrument={instrument} />
          <div className="min-w-0">
            <div className="font-semibold font-mono-num">{instrument.symbol}</div>
            <div className="text-[11px] text-muted truncate">
              {instrument.name} · {ASSET_CLASS_LABELS[instrument.assetClass]} · {instrument.quoteCurrency}
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {perf && (
              <span className="text-[11px] font-mono-num text-muted">
                {perf.trades} trades · {formatR(perf.netR)}
              </span>
            )}
            <Button variant="outline" size="sm" onClick={onToggleFavorite}>
              {favorite ? "★" : "☆"}
            </Button>
            <Button variant="danger" size="sm" onClick={onDelete}>
              ×
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 items-end">
          <div className="flex flex-col gap-1">
            <Label>Pip Size</Label>
            <Input inputMode="decimal" placeholder="—" value={pipSize} onChange={(e) => setPipSize(e.target.value)} onBlur={save} />
          </div>
          <div className="flex flex-col gap-1">
            <Label>Point Size</Label>
            <Input inputMode="decimal" placeholder="—" value={pointSize} onChange={(e) => setPointSize(e.target.value)} onBlur={save} />
          </div>
          <div className="flex flex-col gap-1">
            <Label>Decimals</Label>
            <Input inputMode="numeric" value={decimalPlaces} onChange={(e) => setDecimalPlaces(e.target.value)} onBlur={save} />
          </div>
          <div className="flex flex-col gap-1">
            <Label>Move Unit</Label>
            <select
              value={movementUnit}
              onChange={(e) => {
                setMovementUnit(e.target.value as Instrument["movementUnit"]);
                onUpdate({ movementUnit: e.target.value as Instrument["movementUnit"] });
              }}
              className={cn("h-8 px-2 rounded-md bg-surface-2 border border-border text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-accent")}
            >
              {(["pips", "points", "price", "ticks", "percent"] as const).map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </Card>
  );
}