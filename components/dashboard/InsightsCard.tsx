import { Insight } from "@/lib/calculations/insights";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

const DOT = {
  positive: "bg-green shadow-[0_0_10px_rgba(34,197,94,0.8)]",
  negative: "bg-red shadow-[0_0_10px_rgba(239,68,68,0.8)]",
  neutral: "bg-accent shadow-[0_0_10px_rgba(99,102,241,0.8)]",
} as const;

export function InsightsCard({ insights }: { insights: Insight[] }) {
  if (insights.length === 0) return null;
  return (
    <Card className="relative overflow-hidden">
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent/20 blur-3xl" />
      <CardHeader className="flex items-center gap-2">
        <span className="text-gold">✦</span>
        <CardTitle>Edge Insights</CardTitle>
        <span className="ml-auto text-[10px] text-muted">auto-generated from your trades</span>
      </CardHeader>
      <CardContent className="grid gap-3 md:grid-cols-2">
        {insights.map((i, n) => (
          <div
            key={i.title}
            style={{ animationDelay: `${n * 80}ms` }}
            className="animate-fade-up flex gap-3 rounded-lg border border-border bg-surface-2/60 p-3"
          >
            <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", DOT[i.tone])} />
            <div className="min-w-0">
              <div className="text-sm font-semibold">{i.title}</div>
              <div className="mt-0.5 text-[12px] leading-relaxed text-muted">{i.detail}</div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
