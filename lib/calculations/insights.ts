import { Trade } from "@/types/trade";

export interface Insight {
  tone: "positive" | "negative" | "neutral";
  title: string;
  detail: string;
}

interface Group {
  key: string;
  trades: number;
  netR: number;
  avgR: number;
  winRate: number;
}

function groupBy(trades: Trade[], keys: (t: Trade) => string[]): Group[] {
  const map = new Map<string, Trade[]>();
  for (const t of trades) {
    for (const k of keys(t)) {
      const list = map.get(k) ?? [];
      list.push(t);
      map.set(k, list);
    }
  }
  return [...map.entries()].map(([key, list]) => {
    const netR = list.reduce((s, t) => s + t.rMultiple, 0);
    return {
      key,
      trades: list.length,
      netR,
      avgR: netR / list.length,
      winRate: (list.filter((t) => t.pnl > 0).length / list.length) * 100,
    };
  });
}

const fmtR = (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(2)}R`;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Plain-language findings derived from the trade log. Needs a reasonable sample to say anything. */
export function computeInsights(trades: Trade[]): Insight[] {
  if (trades.length < 20) return [];
  const MIN = 8;
  const out: Insight[] = [];
  const total = trades.reduce((s, t) => s + t.rMultiple, 0);
  const baseline = total / trades.length;

  const sessions = groupBy(trades, (t) => [t.session]).filter((g) => g.trades >= MIN);
  const bestSession = [...sessions].sort((a, b) => b.avgR - a.avgR)[0];
  if (bestSession) {
    out.push({
      tone: "positive",
      title: `${bestSession.key} is your strongest session`,
      detail: `${fmtR(bestSession.avgR)} per trade over ${bestSession.trades} trades, ${bestSession.winRate.toFixed(0)}% win rate (journal average ${fmtR(baseline)}).`,
    });
  }

  const setups = groupBy(trades, (t) => t.setupTags).filter((g) => g.trades >= MIN);
  const sortedSetups = [...setups].sort((a, b) => b.avgR - a.avgR);
  const bestSetup = sortedSetups[0];
  const worstSetup = sortedSetups[sortedSetups.length - 1];
  if (bestSetup) {
    out.push({
      tone: "positive",
      title: `${bestSetup.key} setups carry your edge`,
      detail: `${fmtR(bestSetup.netR)} total across ${bestSetup.trades} trades at ${bestSetup.winRate.toFixed(0)}% wins.`,
    });
  }
  if (worstSetup && worstSetup.key !== bestSetup?.key && worstSetup.avgR < baseline) {
    out.push({
      tone: "negative",
      title: `${worstSetup.key} is dragging results`,
      detail: `Only ${fmtR(worstSetup.avgR)} per trade across ${worstSetup.trades} trades, below your ${fmtR(baseline)} average.`,
    });
  }

  const emotional = trades.filter((t) => t.emotions.some((e) => e !== "Calm" && e !== "Confident"));
  const calm = trades.filter((t) => t.emotions.length === 0 || t.emotions.includes("Calm"));
  if (emotional.length >= MIN && calm.length >= MIN) {
    const avg = (list: Trade[]) => list.reduce((s, t) => s + t.rMultiple, 0) / list.length;
    out.push({
      tone: avg(emotional) < avg(calm) ? "negative" : "neutral",
      title: "Emotion shows up in the numbers",
      detail: `Trades tagged FOMO, hesitant or impatient average ${fmtR(avg(emotional))} versus ${fmtR(avg(calm))} when calm.`,
    });
  }

  const days = groupBy(trades, (t) => [WEEKDAYS[new Date(t.date + "T00:00:00Z").getUTCDay()]]).filter((g) => g.trades >= MIN);
  const bestDay = [...days].sort((a, b) => b.avgR - a.avgR)[0];
  if (bestDay) {
    out.push({
      tone: "neutral",
      title: `${bestDay.key}s are your best day`,
      detail: `${fmtR(bestDay.avgR)} per trade over ${bestDay.trades} trades.`,
    });
  }

  // Longest losing streak.
  const ordered = [...trades].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  let run = 0;
  let longest = 0;
  for (const t of ordered) {
    run = t.pnl < 0 ? run + 1 : t.pnl > 0 ? 0 : run;
    longest = Math.max(longest, run);
  }
  if (longest >= 3) {
    out.push({
      tone: "neutral",
      title: `Longest losing streak: ${longest} trades`,
      detail: "Size your risk so a streak this long stays survivable.",
    });
  }

  return out.slice(0, 5);
}
