import { Trade } from "@/types/trade";
import { analyzeSet, compareConditions } from "./engine";
import { ConditionRow, ConditionSpec } from "./types";

/** Binary conditions derived from trade structure. Both sides of each condition
 *  are researched (present vs absent), so presence alone never looks like an edge. */
export const CONDITION_SPECS: ConditionSpec[] = [
  // Liquidity
  {
    id: "inducement",
    label: "Inducement",
    group: "Liquidity",
    presentLabel: "Inducement present",
    absentLabel: "No inducement",
    test: (t) => t.inducement === "Present" || t.liquidityEvents.includes("Inducement"),
  },
  {
    id: "stop-hunt",
    label: "Stop Hunt",
    group: "Liquidity",
    presentLabel: "Stop Hunt",
    absentLabel: "No Stop Hunt",
    test: (t) => t.liquidityEvents.includes("Stop Hunt"),
  },
  {
    id: "liquidity-sweep",
    label: "Liquidity Sweep",
    group: "Liquidity",
    presentLabel: "Liquidity Sweep",
    absentLabel: "No Liquidity Sweep",
    test: (t) => t.liquidityEvents.includes("Liquidity Sweep"),
  },
  {
    id: "liquidity-taken",
    label: "Liquidity Taken",
    group: "Liquidity",
    presentLabel: "Liquidity taken",
    absentLabel: "Liquidity not taken",
    test: (t) => t.liquidityTaken === "Yes",
  },
  {
    id: "equal-highs",
    label: "Equal Highs",
    group: "Liquidity",
    presentLabel: "Equal Highs",
    absentLabel: "No Equal Highs",
    test: (t) => t.liquidityEvents.includes("Equal Highs"),
  },
  {
    id: "equal-lows",
    label: "Equal Lows",
    group: "Liquidity",
    presentLabel: "Equal Lows",
    absentLabel: "No Equal Lows",
    test: (t) => t.liquidityEvents.includes("Equal Lows"),
  },
  {
    id: "prev-high",
    label: "Previous High",
    group: "Liquidity",
    presentLabel: "Previous High",
    absentLabel: "No Previous High",
    test: (t) => t.liquidityEvents.includes("Previous High"),
  },
  {
    id: "prev-low",
    label: "Previous Low",
    group: "Liquidity",
    presentLabel: "Previous Low",
    absentLabel: "No Previous Low",
    test: (t) => t.liquidityEvents.includes("Previous Low"),
  },

  // Structure
  {
    id: "ob-fresh",
    label: "Fresh OB",
    group: "Structure",
    presentLabel: "Fresh OB",
    absentLabel: "Not a fresh OB",
    test: (t) => t.obQuality === "Fresh",
  },
  {
    id: "ob-mitigated",
    label: "Mitigated OB",
    group: "Structure",
    presentLabel: "Mitigated OB",
    absentLabel: "Not a mitigated OB",
    test: (t) => t.obQuality === "Mitigated",
  },
  {
    id: "new-leg",
    label: "New market leg",
    group: "Structure",
    presentLabel: "New leg",
    absentLabel: "Existing / late leg",
    test: (t) => t.marketStructureLeg === "New leg",
  },
  {
    id: "discount",
    label: "Discount",
    group: "Structure",
    presentLabel: "Discount entry",
    absentLabel: "Not in discount",
    test: (t) => t.structureLocation === "Discount",
  },
  {
    id: "premium",
    label: "Premium",
    group: "Structure",
    presentLabel: "Premium entry",
    absentLabel: "Not in premium",
    test: (t) => t.structureLocation === "Premium",
  },
  {
    id: "equilibrium",
    label: "Equilibrium",
    group: "Structure",
    presentLabel: "Equilibrium entry",
    absentLabel: "Not equilibrium",
    test: (t) => t.structureLocation === "Equilibrium",
  },
  {
    id: "fvg",
    label: "FVG",
    group: "Structure",
    presentLabel: "FVG",
    absentLabel: "No FVG",
    test: (t) => t.setupTags.includes("FVG"),
  },
  {
    id: "breaker",
    label: "Breaker",
    group: "Structure",
    presentLabel: "Breaker",
    absentLabel: "No Breaker",
    test: (t) => t.setupTags.includes("Breaker"),
  },
  {
    id: "mitigation-block",
    label: "Mitigation Block",
    group: "Structure",
    presentLabel: "Mitigation Block",
    absentLabel: "No Mitigation Block",
    test: (t) => t.setupTags.includes("Mitigation Block"),
  },
  {
    id: "ote",
    label: "OTE",
    group: "Structure",
    presentLabel: "OTE",
    absentLabel: "No OTE",
    test: (t) => t.setupTags.includes("OTE"),
  },

  // Confirmation
  {
    id: "choch",
    label: "CHoCH",
    group: "Confirmation",
    presentLabel: "CHoCH",
    absentLabel: "No CHoCH",
    test: (t) => t.choch === "Present" || t.confirmations.includes("CHoCH"),
  },
  {
    id: "bos",
    label: "BOS",
    group: "Confirmation",
    presentLabel: "BOS",
    absentLabel: "No BOS",
    test: (t) => t.bos === "Present" || t.confirmations.includes("BOS"),
  },
  {
    id: "displacement",
    label: "Displacement",
    group: "Confirmation",
    presentLabel: "Displacement",
    absentLabel: "No displacement",
    test: (t) => t.displacement === "Present",
  },
  {
    id: "retest",
    label: "Retest",
    group: "Confirmation",
    presentLabel: "Retest",
    absentLabel: "No retest",
    test: (t) => t.confirmations.includes("Retest"),
  },

  // Bias
  {
    id: "htf-aligned",
    label: "HTF alignment",
    group: "Bias",
    presentLabel: "HTF aligned",
    absentLabel: "HTF counter-trend / neutral",
    test: (t) => t.htfAlignment === "Aligned",
  },
  {
    id: "htf-counter",
    label: "HTF counter-trend",
    group: "Bias",
    presentLabel: "HTF counter-trend",
    absentLabel: "HTF aligned / neutral",
    test: (t) => t.htfAlignment === "Counter-trend",
  },
  {
    id: "htf-bullish",
    label: "HTF bullish",
    group: "Bias",
    presentLabel: "HTF bullish",
    absentLabel: "HTF not bullish",
    test: (t) => t.htfBias === "Bullish",
  },
  {
    id: "htf-bearish",
    label: "HTF bearish",
    group: "Bias",
    presentLabel: "HTF bearish",
    absentLabel: "HTF not bearish",
    test: (t) => t.htfBias === "Bearish",
  },
  {
    id: "buy-side",
    label: "Buy-side bias",
    group: "Bias",
    presentLabel: "Buy Side",
    absentLabel: "Sell Side / neutral",
    test: (t) => t.tradingBias === "Buy Side",
  },
  {
    id: "sell-side",
    label: "Sell-side bias",
    group: "Bias",
    presentLabel: "Sell Side",
    absentLabel: "Buy Side / neutral",
    test: (t) => t.tradingBias === "Sell Side",
  },

  // Context
  {
    id: "asia",
    label: "Asia session",
    group: "Context",
    presentLabel: "Asia",
    absentLabel: "Outside Asia",
    test: (t) => t.session === "Asia",
  },
  {
    id: "london",
    label: "London session",
    group: "Context",
    presentLabel: "London",
    absentLabel: "Outside London",
    test: (t) => t.session === "London",
  },
  {
    id: "new-york",
    label: "New York session",
    group: "Context",
    presentLabel: "New York",
    absentLabel: "Outside New York",
    test: (t) => t.session === "New York",
  },
  {
    id: "overlap",
    label: "London/NY overlap",
    group: "Context",
    presentLabel: "London/NY Overlap",
    absentLabel: "Outside overlap",
    test: (t) => t.session === "London/NY Overlap",
  },
  {
    id: "buy",
    label: "Buy direction",
    group: "Context",
    presentLabel: "BUY",
    absentLabel: "SELL",
    test: (t) => t.direction === "BUY",
  },
  {
    id: "sell",
    label: "Sell direction",
    group: "Context",
    presentLabel: "SELL",
    absentLabel: "BUY",
    test: (t) => t.direction === "SELL",
  },

  // Execution
  {
    id: "entry-a-plus",
    label: "A+ setup",
    group: "Execution",
    presentLabel: "A+ quality",
    absentLabel: "Below A+",
    test: (t) => t.entryQuality === "A+",
  },
  {
    id: "entry-a",
    label: "A setup",
    group: "Execution",
    presentLabel: "A quality",
    absentLabel: "Not A",
    test: (t) => t.entryQuality === "A",
  },
  {
    id: "entry-b",
    label: "B setup",
    group: "Execution",
    presentLabel: "B quality",
    absentLabel: "Not B",
    test: (t) => t.entryQuality === "B",
  },
  {
    id: "entry-c",
    label: "C setup",
    group: "Execution",
    presentLabel: "C quality",
    absentLabel: "Not C",
    test: (t) => t.entryQuality === "C",
  },
  {
    id: "exec-perfect",
    label: "Perfect execution",
    group: "Execution",
    presentLabel: "Perfect execution",
    absentLabel: "Not perfect",
    test: (t) => t.executionQuality === "Perfect",
  },
  {
    id: "exec-good",
    label: "Good execution",
    group: "Execution",
    presentLabel: "Good execution",
    absentLabel: "Not good",
    test: (t) => t.executionQuality === "Good",
  },
  {
    id: "exec-average",
    label: "Average execution",
    group: "Execution",
    presentLabel: "Average execution",
    absentLabel: "Not average",
    test: (t) => t.executionQuality === "Average",
  },
  {
    id: "exec-poor",
    label: "Poor execution",
    group: "Execution",
    presentLabel: "Poor execution",
    absentLabel: "Not poor",
    test: (t) => t.executionQuality === "Poor",
  },
];

/** Evaluate every condition against a pool. Rows with neither side meeting
 *  `minTrades` are dropped. Sorted so the strongest conditions float up. */
export function evaluateConditions(trades: Trade[], minTrades = 3): ConditionRow[] {
  const pool = trades.filter((t) => t.status !== "Cancelled");
  const rows: ConditionRow[] = [];
  for (const spec of CONDITION_SPECS) {
    const present = pool.filter(spec.test);
    const absent = pool.filter((t) => !spec.test(t));
    if (present.length < minTrades && absent.length < minTrades) continue;
    rows.push({
      id: spec.id,
      label: spec.label,
      group: spec.group,
      presentLabel: spec.presentLabel,
      absentLabel: spec.absentLabel,
      present,
      absent,
      presentAnalysis: analyzeSet(present),
      absentAnalysis: analyzeSet(absent),
      impact: compareConditions(analyzeSet(present), analyzeSet(absent)),
    });
  }
  const scored = rows.map((r) => {
    const delta = r.impact.usable ? r.impact.avgRDelta : 0;
    return { r, sortKey: delta };
  });
  return scored.sort((a, b) => b.sortKey - a.sortKey).map((x) => x.r);
}