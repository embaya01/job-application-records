"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import type { DailyCount } from "@/lib/db/queries";

type Props = {
  data30: DailyCount[];
  data90: DailyCount[];
};

const RANGES = [
  { value: 7 as const, label: "7d" },
  { value: 30 as const, label: "30d" },
  { value: 90 as const, label: "90d" },
];

export function DailyCountChart({ data30, data90 }: Props) {
  const [range, setRange] = useState<7 | 30 | 90>(30);

  const source = range === 90 ? data90 : data30;
  const data = source.slice(-range).map((d) => ({
    ...d,
    label: formatTick(d.date),
  }));

  const total = data.reduce((sum, d) => sum + d.count, 0);
  const max = Math.max(1, ...data.map((d) => d.count));
  const avg = data.length ? total / data.length : 0;

  return (
    <section className="surface-card p-6">
      <header className="flex items-end justify-between mb-5 gap-4 flex-wrap">
        <div>
          <h2 className="text-sm font-medium text-fg">Applications per day</h2>
          <p className="text-xs text-fg-muted mt-1 tabular">
            {total.toLocaleString()} total · avg {avg.toFixed(1)}/day · peak {max}
          </p>
        </div>
        <div className="inline-flex items-center gap-0.5 rounded-md border border-border bg-surface p-0.5 font-mono text-[11px]">
          {RANGES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => setRange(value)}
              className={cn(
                "px-2.5 py-1 rounded transition-colors",
                range === value
                  ? "bg-surface-3 text-fg"
                  : "text-fg-subtle hover:text-fg"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <div className="h-[220px] -ml-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.22} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              interval={range === 7 ? 0 : range === 30 ? 4 : 14}
              minTickGap={8}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={28}
              allowDecimals={false}
              tickMargin={6}
            />
            <Tooltip
              cursor={{
                stroke: "var(--border-strong)",
                strokeWidth: 1,
                strokeDasharray: "3 3",
              }}
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border-strong)",
                borderRadius: "8px",
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
                padding: "8px 10px",
                color: "var(--fg)",
                boxShadow: "0 8px 24px -8px rgba(0,0,0,0.4)",
              }}
              labelStyle={{ color: "var(--fg-muted)", marginBottom: 4 }}
              formatter={(v) => {
                const n = typeof v === "number" ? v : Number(v);
                return [`${n} ${n === 1 ? "application" : "applications"}`, ""];
              }}
              separator=""
            />
            <Area
              type="monotone"
              dataKey="count"
              stroke="var(--chart-1)"
              strokeWidth={1.75}
              fill="url(#chartFill)"
              dot={false}
              activeDot={{
                r: 4,
                fill: "var(--chart-1)",
                stroke: "var(--bg)",
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function formatTick(iso: string) {
  const [, m, d] = iso.split("-");
  const monthShort = new Date(`${iso}T00:00:00Z`).toLocaleString("en-US", { month: "short" });
  return `${monthShort} ${parseInt(d, 10)}`;
}
