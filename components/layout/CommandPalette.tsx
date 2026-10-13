"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useUIStore } from "@/lib/store/ui";

interface Command {
  id: string;
  label: string;
  hint: string;
  run: () => void;
}

const PAGES = [
  ["Dashboard", "/dashboard"],
  ["Backtesting", "/backtesting"],
  ["Trades", "/trades"],
  ["Research", "/research"],
  ["Analytics", "/analytics"],
  ["Strategies", "/strategies"],
  ["Instruments", "/instruments"],
  ["Accounts", "/accounts"],
  ["Journal", "/journal"],
  ["Settings", "/settings"],
] as const;

/** Ctrl/Cmd+K quick navigation. */
export function CommandPalette() {
  const router = useRouter();
  const openAddTrade = useUIStore((s) => s.openAddTrade);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
        setQuery("");
        setActive(0);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onOpen = () => {
      setOpen(true);
      setQuery("");
      setActive(0);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-command-palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("open-command-palette", onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const commands = useMemo<Command[]>(
    () => [
      { id: "add", label: "Add trade", hint: "Action", run: openAddTrade },
      ...PAGES.map(([label, href]) => ({
        id: href,
        label: `Go to ${label}`,
        hint: "Page",
        run: () => router.push(href),
      })),
    ],
    [router, openAddTrade],
  );

  const results = commands.filter((c) => c.label.toLowerCase().includes(query.toLowerCase()));

  function choose(c: Command | undefined) {
    if (!c) return;
    setOpen(false);
    c.run();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 px-4 pt-[15vh] backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div
        className="animate-fade-up w-full max-w-lg overflow-hidden rounded-xl border border-border bg-surface shadow-[0_20px_60px_-10px_rgba(0,0,0,0.8)]"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter") {
              choose(results[active]);
            }
          }}
          placeholder="Type a command or page…"
          className="w-full border-b border-border bg-transparent px-4 py-3 text-sm outline-none placeholder:text-muted"
        />
        <ul className="max-h-72 overflow-y-auto p-1.5">
          {results.length === 0 && <li className="px-3 py-6 text-center text-xs text-muted">No matches</li>}
          {results.map((c, i) => (
            <li key={c.id}>
              <button
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(c)}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm ${
                  i === active ? "bg-accent/15 text-accent" : "text-foreground"
                }`}
              >
                {c.label}
                <span className="text-[10px] uppercase tracking-wide text-muted">{c.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
