"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useJournalStore } from "@/lib/store";
import { Instrument } from "@/types/instrument";
import { ASSET_CLASS_LABELS } from "@/types/instrument";
import { defaultInstrumentForSymbol } from "@/lib/catalog/instruments";
import { cn } from "@/lib/utils";

interface InstrumentSelectProps {
  value: string;
  onChange: (instrument: Instrument, symbol: string) => void;
  placeholder?: string;
  allowCustom?: boolean;
  showFavorites?: boolean;
  autoFocus?: boolean;
}

export function InstrumentSelect({
  value,
  onChange,
  placeholder = "Search instrument…",
  allowCustom = true,
  showFavorites = true,
  autoFocus = false,
}: InstrumentSelectProps) {
  const instruments = useJournalStore((s) => s.instruments);
  const recent = useJournalStore((s) => s.recentInstruments);
  const favorites = useJournalStore((s) => s.favoriteInstruments);
  const addInstrument = useJournalStore((s) => s.addInstrument);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  const selected = instruments.find((i) => i.symbol === value) ?? defaultInstrumentForSymbol(value || "");

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", handler);
    return () => window.removeEventListener("mousedown", handler);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q) return instruments;
    return instruments.filter(
      (i) => i.symbol.toUpperCase().includes(q) || i.name.toUpperCase().includes(q) || ASSET_CLASS_LABELS[i.assetClass].toUpperCase().includes(q)
    );
  }, [query, instruments]);

  const grouped = useMemo(() => {
    const order = ["FOREX", "METALS", "CRYPTO", "INDEX", "STOCK", "FUTURES", "OTHER"] as const;
    return order
      .map((cls) => ({ cls, items: filtered.filter((i) => i.assetClass === cls) }))
      .filter((g) => g.items.length > 0);
  }, [filtered]);

  const recentInstruments = useMemo(
    () => recent.map((s) => instruments.find((i) => i.symbol === s)).filter((i): i is Instrument => !!i),
    [recent, instruments]
  );

  function select(instrument: Instrument) {
    setOpen(false);
    setQuery("");
    onChange(instrument, instrument.symbol);
  }

  function selectCustom() {
    const symbol = query.trim().toUpperCase();
    if (!symbol) return;
    const existing = instruments.find((i) => i.symbol === symbol);
    const instrument = existing ?? addInstrument(defaultInstrumentForSymbol(symbol));
    select({ ...instrument, symbol });
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen(!open);
          setQuery("");
        }}
        className="w-full flex items-center justify-between gap-2 h-10 px-3 rounded-md border border-border bg-surface-2 text-sm text-left hover:bg-surface-1 transition-colors"
      >
        <span className="flex items-center gap-2 min-w-0">
          {selected.symbol ? (
            <>
              <AssetBadge instrument={selected} />
              <span className="font-semibold text-foreground">{selected.symbol}</span>
              <span className="text-muted text-xs truncate">{selected.name}</span>
            </>
          ) : (
            <span className="text-muted">{placeholder}</span>
          )}
        </span>
        <span className={cn("text-muted text-[10px] transition-transform", open && "rotate-180")}>▼</span>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 bg-surface-1 border border-border rounded-lg shadow-xl overflow-hidden flex flex-col">
          <div className="p-2 border-b border-border">
            <input
              autoFocus={autoFocus}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              className="w-full h-9 px-3 rounded-md bg-surface-2 border border-border text-sm placeholder:text-muted outline-none focus:border-accent"
            />
          </div>
          <div className="max-h-72 overflow-y-auto">
            {query.trim() === "" && showFavorites && favorites.length > 0 && (
              <Group label="Favorites">
                {favorites
                  .map((s) => instruments.find((i) => i.symbol === s))
                  .filter((i): i is Instrument => !!i)
                  .map((i) => (
                    <Item key={i.symbol} instrument={i} active={i.symbol === value} onSelect={() => select(i)} />
                  ))}
              </Group>
            )}
            {query.trim() === "" && recentInstruments.length > 0 && (
              <Group label="Recent">
                {recentInstruments.map((i) => (
                  <Item key={i.symbol} instrument={i} active={i.symbol === value} onSelect={() => select(i)} />
                ))}
              </Group>
            )}
            {grouped.map((g) => (
              <Group key={g.cls} label={ASSET_CLASS_LABELS[g.cls]}>
                {g.items.map((i) => (
                  <Item key={i.symbol} instrument={i} active={i.symbol === value} onSelect={() => select(i)} />
                ))}
              </Group>
            ))}
            {grouped.length === 0 && allowCustom && (
              <button
                type="button"
                onClick={selectCustom}
                className="w-full px-3 py-2.5 text-left text-sm bg-accent/10 text-accent hover:bg-accent/20"
              >
                Add <b>{query.trim().toUpperCase()}</b> as custom instrument
              </button>
            )}
            {grouped.length === 0 && !allowCustom && (
              <div className="px-3 py-6 text-center text-muted text-sm">No instruments match “{query}”</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-muted">{label}</div>
      {children}
    </div>
  );
}

function Item({
  instrument,
  active,
  onSelect,
}: {
  instrument: Instrument;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "w-full flex items-center gap-2 px-3 py-2 text-left text-sm hover:bg-surface-2 transition-colors",
        active && "bg-accent/10"
      )}
    >
      <AssetBadge instrument={instrument} />
      <span className="font-semibold font-mono-num">{instrument.symbol}</span>
      <span className="text-muted text-xs truncate">{instrument.name}</span>
    </button>
  );
}

export function AssetBadge({ instrument }: { instrument: Instrument }) {
  const cls = instrument.assetClass;
  const tone =
    cls === "FOREX"
      ? "bg-blue/15 text-blue"
      : cls === "METALS"
      ? "bg-amber/15 text-amber"
      : cls === "CRYPTO"
      ? "bg-orange/15 text-orange"
      : cls === "INDEX"
      ? "bg-purple/15 text-purple"
      : cls === "STOCK"
      ? "bg-green/15 text-green"
      : "bg-muted/15 text-muted";
  const label =
    cls === "FOREX" ? "FX"
    : cls === "METALS" ? "MT"
    : cls === "CRYPTO" ? "CR"
    : cls === "INDEX" ? "ID"
    : cls === "STOCK" ? "ST"
    : cls === "FUTURES" ? "FT"
    : "OT";
  return (
    <span className={cn("flex items-center justify-center w-7 h-5 rounded text-[9px] font-bold tracking-wide shrink-0", tone)}>
      {label}
    </span>
  );
}

export function classifySymbolForDisplay(symbol: string): string {
  return symbol.toUpperCase();
}