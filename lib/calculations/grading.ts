import { ScoreRule } from "@/types/strategy";
import { Trade } from "@/types/trade";

export const DEFAULT_SCORE_RULES: ScoreRule[] = [
  { id: "htf-alignment", label: "HTF Alignment", points: 2 },
  { id: "ltf-alignment", label: "LTF Alignment", points: 2 },
  { id: "order-block", label: "Order Block Present", points: 2 },
  { id: "inducement", label: "Inducement Present", points: 2 },
  { id: "liquidity-sweep", label: "Liquidity Sweep", points: 1 },
  { id: "displacement", label: "Displacement", points: 1 },
];

export interface ScoreBreakdownItem {
  label: string;
  points: number;
  earned: boolean;
}

export interface SetupScoreResult {
  score: number;
  maxScore: number;
  grade: string;
  breakdown: ScoreBreakdownItem[];
}

function tradeSatisfiesRule(trade: Partial<Trade>, ruleId: string): boolean {
  switch (ruleId) {
    case "htf-alignment":
      return trade.htfAlignment === "Aligned";
    case "ltf-alignment":
      return trade.htfBias === trade.ltfBias && trade.htfBias != null && trade.htfBias !== "Neutral";
    case "order-block":
      return (trade.orderBlocks?.length ?? 0) > 0;
    case "inducement":
      return trade.inducement === "Present" || (trade.liquidityEvents?.includes("Inducement") ?? false);
    case "liquidity-sweep":
      return trade.liquidityEvents?.includes("Liquidity Sweep") || trade.liquidityEvents?.includes("Stop Hunt") || false;
    case "displacement":
      return trade.confirmations?.includes("Displacement") ?? false;
    default:
      return false;
  }
}

export function computeSetupScore(
  trade: Partial<Trade>,
  rules: ScoreRule[] = DEFAULT_SCORE_RULES
): SetupScoreResult {
  const maxScore = rules.reduce((sum, r) => sum + r.points, 0);
  let score = 0;
  const breakdown: ScoreBreakdownItem[] = [];

  for (const rule of rules) {
    const earned = tradeSatisfiesRule(trade, rule.id);
    if (earned) score += rule.points;
    breakdown.push({ label: rule.label, points: rule.points, earned });
  }

  const pct = maxScore > 0 ? score / maxScore : 0;
  let grade = "C";
  if (pct >= 0.95) grade = "A+";
  else if (pct >= 0.8) grade = "A";
  else if (pct >= 0.6) grade = "B";
  else if (pct >= 0.4) grade = "C";
  else grade = "Invalid";

  return { score, maxScore, grade, breakdown };
}
