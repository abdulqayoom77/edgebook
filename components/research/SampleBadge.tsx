import { SampleStrength } from "@/lib/research/types";
import { cn } from "@/lib/utils";

export function SampleBadge({ sample, size = "sm" }: { sample: SampleStrength; size?: "sm" | "md" }) {
  return (
    <span
      title={sample.note}
      className={cn(
        "inline-flex items-center gap-1 rounded font-mono-num whitespace-nowrap",
        size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[11px]",
        sample.tone === "error" && "bg-red-soft text-red",
        sample.tone === "warn" && "bg-amber/15 text-amber",
        sample.tone === "ok" && "bg-accent/10 text-accent",
        sample.tone === "good" && "bg-green-soft text-green"
      )}
    >
      {sample.n}
      <span className="opacity-80">{sample.label}</span>
    </span>
  );
}