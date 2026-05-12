"use client";

import { Bell, Check } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";
import { completeReminder } from "@/app/(dashboard)/actions";
import type { ReminderWithApplication } from "@/lib/db/queries";
import { cn } from "@/lib/utils";

export function RemindersStrip({ reminders }: { reminders: ReminderWithApplication[] }) {
  const [pending, startTransition] = useTransition();
  if (reminders.length === 0) return null;

  return (
    <section
      className="surface-card p-4 border-status-screening/30 bg-[color-mix(in_oklab,var(--status-screening)_6%,var(--surface))]"
    >
      <header className="flex items-center gap-2 mb-3">
        <Bell className="size-4 text-status-screening" />
        <h2 className="text-sm font-medium text-fg">
          {reminders.length} {reminders.length === 1 ? "reminder due" : "reminders due"}
        </h2>
      </header>
      <ul className="space-y-1.5">
        {reminders.map((r) => {
          const overdue = new Date(r.dueAt).getTime() < startOfToday().getTime();
          return (
            <li
              key={r.id}
              className="flex items-start gap-3 group rounded-md px-2 py-1.5 hover:bg-surface-2 transition-colors"
            >
              <button
                type="button"
                disabled={pending}
                aria-label="Mark done"
                onClick={() =>
                  startTransition(async () => {
                    await completeReminder(r.id);
                  })
                }
                className="mt-0.5 size-4 rounded border border-border-strong grid place-items-center text-transparent hover:text-fg hover:border-fg transition-colors disabled:opacity-50"
              >
                <Check className="size-3" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-fg leading-snug">{r.note}</p>
                <div className="flex items-center gap-2 mt-0.5 text-[11px] font-mono text-fg-muted">
                  <Link
                    href={`/applications/${r.application.id}`}
                    className="hover:text-fg transition-colors truncate"
                  >
                    {r.application.company}
                  </Link>
                  <span className="text-fg-subtle">·</span>
                  <span className={cn(overdue && "text-status-rejected")}>
                    {formatDue(r.dueAt)}
                  </span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatDue(due: Date | string) {
  const dt = typeof due === "string" ? new Date(due) : due;
  const today = startOfToday();
  const target = new Date(dt);
  target.setHours(0, 0, 0, 0);
  const diff = Math.round((target.getTime() - today.getTime()) / 86_400_000);
  if (diff < 0) return `${Math.abs(diff)}d overdue`;
  if (diff === 0) return "due today";
  if (diff === 1) return "due tomorrow";
  return `due in ${diff}d`;
}
