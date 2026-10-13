import { cn } from "@/lib/utils";
import { CountUp } from "@/components/ui/CountUp";
import { Sparkline } from "@/components/ui/Sparkline";

interface StatCardProps {
  label: string;
  value: string;
  tone?: "neutral" | "positive" | "negative";
  sub?: string;
  /** Optional series drawn as a sparkline under the value. */
  spark?: number[];
  /** Stagger index for the entrance animation. */
  index?: number;
}

export function StatCard({ label, value, tone = "neutral", sub, spark, index = 0 }: StatCardProps) {
  const color = tone === "negative" ? "var(--red)" : "var(--green)";
  return (
    <div
      style={{ animationDelay: `${index * 45}ms` }}
      className={cn(
        "card-surface card-hover animate-fade-up border border-border rounded-xl px-4 py-3 flex flex-col gap-1 min-w-0",
        tone === "positive" && "glow-green",
        tone === "negative" && "glow-red"
      )}
    >
      <span className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted truncate">{label}</span>
      <span
        className={cn(
          "font-mono-num text-xl sm:text-2xl font-semibold tracking-tight truncate",
          tone === "positive" && "text-green",
          tone === "negative" && "text-red",
          tone === "neutral" && "text-foreground"
        )}
      >
        <CountUp value={value} />
      </span>
      {spark && spark.length > 1 && <Sparkline data={spark} color={color} />}
      {sub && <span className="text-[11px] text-muted truncate">{sub}</span>}
    </div>
  );
}
