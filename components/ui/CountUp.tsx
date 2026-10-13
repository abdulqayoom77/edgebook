"use client";

import { useEffect, useRef, useState } from "react";

const NUM = /^(.*?)(\d[\d,]*(?:\.\d+)?)(.*)$/;

/** Animates the first number found in `value` (e.g. "+$4,545.00", "55.0%") from 0. */
export function CountUp({ value, duration = 900 }: { value: string; duration?: number }) {
  const [text, setText] = useState(value);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    const m = NUM.exec(value);
    if (!m || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setText(value);
      return;
    }
    const [, prefix, numStr, suffix] = m;
    const target = parseFloat(numStr.replace(/,/g, ""));
    const decimals = numStr.includes(".") ? numStr.split(".")[1].length : 0;
    const grouped = numStr.includes(",");
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const n = (target * eased).toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
        useGrouping: grouped,
      });
      setText(prefix + n + suffix);
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [value, duration]);

  return <>{text}</>;
}
