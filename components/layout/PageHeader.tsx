export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="min-h-14 shrink-0 border-b border-border backdrop-blur flex items-center justify-between gap-3 px-4 md:px-6 py-2">
      <div>
        <h1 className="text-base font-semibold tracking-tight text-foreground">{title}</h1>
        {subtitle && <p className="text-[11px] text-muted mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
