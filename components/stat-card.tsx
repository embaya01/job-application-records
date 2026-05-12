import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  trend,
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  trend?: "up" | "down" | "flat";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "surface-card px-4 py-3.5 flex flex-col gap-1.5 transition-colors hover:border-border-strong",
        className
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-[11px] uppercase tracking-[0.08em] text-fg-subtle font-medium">
          {label}
        </p>
        {trend && (
          <span
            className={cn(
              "text-[10px] font-mono",
              trend === "up" && "text-status-offer",
              trend === "down" && "text-status-rejected",
              trend === "flat" && "text-fg-subtle"
            )}
          >
            {trend === "up" ? "↑" : trend === "down" ? "↓" : "—"}
          </span>
        )}
      </div>
      <p className="text-3xl font-medium tabular text-fg leading-none tracking-tight">
        {value}
      </p>
      {hint && (
        <p className="text-xs text-fg-muted tabular">{hint}</p>
      )}
    </div>
  );
}
