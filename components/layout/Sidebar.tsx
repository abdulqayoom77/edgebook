"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: "◧" },
  { href: "/backtesting", label: "Backtesting", icon: "▤" },
  { href: "/trades", label: "Trades", icon: "≡" },
  { href: "/research", label: "Research", icon: "⌾" },
  { href: "/analytics", label: "Analytics", icon: "◱" },
  { href: "/strategies", label: "Strategies", icon: "◈" },
  { href: "/instruments", label: "Instruments", icon: "◉" },
  { href: "/accounts", label: "Accounts", icon: "◫" },
  { href: "/journal", label: "Journal", icon: "☰" },
  { href: "/settings", label: "Settings", icon: "⚙" },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "shrink-0 border-r border-border bg-surface flex flex-col h-screen sticky top-0 transition-all",
        collapsed ? "w-14" : "w-56 max-md:w-14"
      )}
    >
      <div className="h-12 flex items-center px-3 border-b border-border shrink-0">
        <span className="h-6 w-6 shrink-0 rounded-md bg-gradient-to-br from-gold to-amber shadow-[0_0_14px_-2px_rgba(232,185,35,0.6)] flex items-center justify-center text-[11px] font-black text-black max-md:mx-auto">
          G
        </span>
        {!collapsed && (
          <span className="ml-2 text-sm font-semibold tracking-tight text-foreground truncate max-md:hidden">
            GOLD JOURNAL
          </span>
        )}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="ml-auto max-md:hidden h-6 w-6 flex items-center justify-center rounded text-muted hover:text-foreground hover:bg-surface-2"
        >
          {collapsed ? "»" : "«"}
        </button>
      </div>
      <nav className="flex-1 py-2 px-2 flex flex-col gap-0.5">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex items-center gap-2.5 px-2.5 h-8 rounded-md text-sm font-medium transition-colors max-md:justify-center",
                active
                  ? "bg-accent/15 text-accent before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-0.5 before:rounded-full before:bg-accent"
                  : "text-muted hover:text-foreground hover:bg-surface-2"
              )}
              title={collapsed ? item.label : undefined}
            >
              <span className="w-4 text-center shrink-0">{item.icon}</span>
              {!collapsed && <span className="truncate max-md:hidden">{item.label}</span>}
            </Link>
          );
        })}
      </nav>
      <button
        onClick={() => window.dispatchEvent(new Event("open-command-palette"))}
        className="mx-2 mb-2 flex h-8 items-center justify-between rounded-md border border-border bg-surface-2 px-2.5 text-[11px] text-muted hover:text-foreground max-md:hidden"
      >
        <span>Quick search</span>
        <kbd className="rounded border border-border px-1 font-mono-num text-[10px]">Ctrl K</kbd>
      </button>
      {!collapsed && (
        <div className="px-3 py-3 border-t border-border text-[11px] text-muted max-md:hidden">
          Multi-asset trade journal & backtesting
        </div>
      )}
    </aside>
  );
}
