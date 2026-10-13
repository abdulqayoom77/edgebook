import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes } from "react";

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  tone?: "default" | "green" | "red";
}

export function Chip({ active, tone = "default", className, children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      className={cn(
        "h-7 px-2.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap",
        active
          ? tone === "green"
            ? "bg-green-soft border-green text-green"
            : tone === "red"
            ? "bg-red-soft border-red text-red"
            : "bg-accent border-accent text-accent-foreground"
          : "bg-surface-2 border-border text-muted hover:text-foreground hover:border-foreground/30",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
