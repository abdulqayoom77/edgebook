"use client";

import { ResearchFilter } from "@/lib/research/types";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { activeFilterCount } from "@/lib/research/filters";
import { ASSET_CLASS_LABELS } from "@/types/instrument";
import { TRADE_CATEGORY_LABELS } from "@/types/trade";

function ChipGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[10px] uppercase tracking-wide text-muted">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

export function ResearchFilters({
  filter,
  onChange,
  allSymbols,
  allTimeframes,
  strategies,
}: {
  filter: ResearchFilter;
  onChange: (f: ResearchFilter) => void;
  allSymbols: string[];
  allTimeframes: string[];
  strategies: { id: string; name: string }[];
}) {
  const toggle = <T,>(key: keyof ResearchFilter, value: T) => {
    const current = filter[key] as T[];
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    onChange({ ...filter, [key]: next });
  };

  const count = activeFilterCount(filter);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={filter.dateFrom}
            onChange={(e) => onChange({ ...filter, dateFrom: e.target.value })}
            className="h-7 text-xs"
          />
          <span className="text-muted text-xs">→</span>
          <Input
            type="date"
            value={filter.dateTo}
            onChange={(e) => onChange({ ...filter, dateTo: e.target.value })}
            className="h-7 text-xs"
          />
        </div>
        <span className="text-[11px] text-muted">
          {count === 0 ? "All trades" : `${count} filter${count > 1 ? "s" : ""} active`}
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          onClick={() =>
            onChange({
              dateFrom: "",
              dateTo: "",
              symbols: [],
              assetClasses: [],
              strategyIds: [],
              directions: [],
              sessions: [],
              executionTimeframes: [],
              categories: [],
              entryQualities: [],
              executionQualities: [],
            })
          }
        >
          Clear filters
        </Button>
      </div>

      <ChipGroup label="Instruments">
        {allSymbols.map((s) => (
          <Chip key={s} active={filter.symbols.includes(s)} onClick={() => toggle("symbols", s)}>
            {s}
          </Chip>
        ))}
      </ChipGroup>

      <ChipGroup label="Asset class">
        {Object.entries(ASSET_CLASS_LABELS).map(([value, label]) => (
          <Chip
            key={value}
            active={filter.assetClasses.includes(value as ResearchFilter["assetClasses"][number])}
            onClick={() => toggle("assetClasses", value as ResearchFilter["assetClasses"][number])}
          >
            {label}
          </Chip>
        ))}
      </ChipGroup>

      <ChipGroup label="Strategy">
        {strategies.map((s) => (
          <Chip key={s.id} active={filter.strategyIds.includes(s.id)} onClick={() => toggle("strategyIds", s.id)}>
            {s.name}
          </Chip>
        ))}
      </ChipGroup>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ChipGroup label="Direction">
          {(["BUY", "SELL"] as const).map((d) => (
            <Chip key={d} active={filter.directions.includes(d)} onClick={() => toggle("directions", d)} tone={d === "BUY" ? "green" : "red"}>
              {d}
            </Chip>
          ))}
        </ChipGroup>

        <ChipGroup label="Session">
          {["Asia", "London", "New York", "London/NY Overlap", "Other"].map((s) => (
            <Chip key={s} active={filter.sessions.includes(s as ResearchFilter["sessions"][number])} onClick={() => toggle("sessions", s as ResearchFilter["sessions"][number])}>
              {s}
            </Chip>
          ))}
        </ChipGroup>

        <ChipGroup label="Execution timeframe">
          {allTimeframes.map((t) => (
            <Chip key={t} active={filter.executionTimeframes.includes(t)} onClick={() => toggle("executionTimeframes", t)}>
              {t}
            </Chip>
          ))}
        </ChipGroup>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ChipGroup label="Trade type">
          {(["REAL", "BACKTEST", "PAPER", "CHART_MARKUP"] as const).map((c) => (
            <Chip key={c} active={filter.categories.includes(c)} onClick={() => toggle("categories", c)}>
              {TRADE_CATEGORY_LABELS[c]}
            </Chip>
          ))}
        </ChipGroup>

        <ChipGroup label="Setup quality">
          {(["A+", "A", "B", "C", "Invalid"] as const).map((q) => (
            <Chip key={q} active={filter.entryQualities.includes(q)} onClick={() => toggle("entryQualities", q)} tone={q === "A+" || q === "A" ? "green" : q === "C" || q === "Invalid" ? "red" : "default"}>
              {q}
            </Chip>
          ))}
        </ChipGroup>

        <ChipGroup label="Execution quality">
          {(["Perfect", "Good", "Average", "Poor"] as const).map((q) => (
            <Chip key={q} active={filter.executionQualities.includes(q)} onClick={() => toggle("executionQualities", q)} tone={q === "Perfect" || q === "Good" ? "green" : q === "Poor" ? "red" : "default"}>
              {q}
            </Chip>
          ))}
        </ChipGroup>
      </div>
    </div>
  );
}