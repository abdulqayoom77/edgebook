import { useId } from "react";

/** Tiny dependency-free area sparkline. */
export function Sparkline({
  data,
  color = "var(--green)",
  height = 28,
  draw = false,
}: {
  data: number[];
  color?: string;
  height?: number;
  /** Animate the line drawing itself on mount. */
  draw?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  if (data.length < 2) return null;
  const w = 100;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, height - 2 - ((v - min) / range) * (height - 4)]);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="w-full" style={{ height }} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${w},${height} L0,${height} Z`} fill={`url(#${id})`} className={draw ? "fade-in-late" : undefined} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" pathLength={1} className={draw ? "draw-line" : undefined} />
    </svg>
  );
}
