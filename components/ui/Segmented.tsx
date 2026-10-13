import { cn } from "@/lib/utils";

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  className?: string;
  toneMap?: Partial<Record<T, "green" | "red" | "amber">>;
}

export function Segmented<T extends string>({ options, value, onChange, className, toneMap }: SegmentedProps<T>) {
  return (
    <div className={cn("inline-flex max-w-full overflow-x-auto rounded-md border border-border bg-surface-2 p-0.5", className)}>
      {options.map((opt) => {
        const active = value === opt.value;
        const tone = toneMap?.[opt.value];
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "px-2.5 h-7 text-xs whitespace-nowrap shrink-0 font-medium rounded transition-colors",
              active
                ? tone === "green"
                  ? "bg-green text-white"
                  : tone === "red"
                  ? "bg-red text-white"
                  : tone === "amber"
                  ? "bg-amber text-white"
                  : "bg-accent text-accent-foreground"
                : "text-muted hover:text-foreground"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
