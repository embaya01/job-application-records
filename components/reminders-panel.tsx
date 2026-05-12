"use client";

import { Bell, Check, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import {
  completeReminder,
  createReminder,
  deleteReminder,
  reopenReminder,
} from "@/app/(dashboard)/actions";
import type { Reminder } from "@/lib/db/schema";
import { cn, formatMonoDate } from "@/lib/utils";

const QUICK_PRESETS = [
  { label: "+1d", days: 1 },
  { label: "+3d", days: 3 },
  { label: "+1w", days: 7 },
  { label: "+2w", days: 14 },
];

export function RemindersPanel({
  applicationId,
  reminders,
}: {
  applicationId: string;
  reminders: Reminder[];
}) {
  const [note, setNote] = useState("");
  const [dueAt, setDueAt] = useState<string>(""); // datetime-local
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function setPreset(days: number) {
    const d = new Date();
    d.setHours(9, 0, 0, 0);
    d.setDate(d.getDate() + days);
    setDueAt(toLocalInput(d));
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim() || !dueAt) {
      setError("Add a note and a date");
      return;
    }
    setError(null);
    const due = new Date(dueAt);
    startTransition(async () => {
      const res = await createReminder({
        applicationId,
        dueAt: due,
        note: note.trim(),
      });
      if (res.ok) {
        setNote("");
        setDueAt("");
      } else {
        setError(res.error);
      }
    });
  }

  const open = reminders.filter((r) => !r.doneAt);
  const done = reminders.filter((r) => r.doneAt);

  return (
    <div className="surface-card p-5">
      <div className="flex items-center gap-2 mb-3">
        <Bell className="size-4 text-fg-muted" />
        <h3 className="text-[11px] uppercase tracking-[0.08em] text-fg-subtle font-medium">
          Reminders
        </h3>
      </div>

      <form onSubmit={handleAdd} className="space-y-2.5 mb-4">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Follow up with recruiter…"
          className="w-full h-9 px-3 rounded-md border border-border bg-surface-2 text-sm text-fg placeholder:text-fg-subtle outline-none focus:border-border-strong focus:bg-surface transition-colors"
        />
        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="datetime-local"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
            className="h-9 px-2.5 rounded-md border border-border bg-surface-2 text-sm text-fg outline-none focus:border-border-strong focus:bg-surface transition-colors font-mono"
          />
          <div className="flex gap-1">
            {QUICK_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setPreset(p.days)}
                className="px-2 h-7 rounded border border-border bg-surface hover:border-border-strong text-xs font-mono text-fg-muted hover:text-fg transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={pending}
            className="ml-auto h-9 px-3 inline-flex items-center gap-1.5 rounded-md text-sm font-medium bg-fg text-bg hover:bg-fg/90 transition-colors disabled:opacity-60"
          >
            <Plus className="size-3.5" />
            Add
          </button>
        </div>
        {error && <p className="text-xs text-status-rejected font-mono">⚠ {error}</p>}
      </form>

      {open.length === 0 && done.length === 0 ? (
        <p className="text-xs text-fg-subtle">No reminders yet.</p>
      ) : (
        <ul className="space-y-1.5">
          {open.map((r) => (
            <ReminderRow key={r.id} reminder={r} />
          ))}
          {done.length > 0 && (
            <>
              <li className="pt-2 text-[10px] uppercase tracking-[0.08em] text-fg-subtle font-medium">
                Done
              </li>
              {done.map((r) => (
                <ReminderRow key={r.id} reminder={r} />
              ))}
            </>
          )}
        </ul>
      )}
    </div>
  );
}

function ReminderRow({ reminder }: { reminder: Reminder }) {
  const [pending, startTransition] = useTransition();
  const isDone = Boolean(reminder.doneAt);

  return (
    <li className="flex items-start gap-2 group">
      <button
        type="button"
        disabled={pending}
        aria-label={isDone ? "Reopen" : "Mark done"}
        onClick={() =>
          startTransition(async () => {
            if (isDone) await reopenReminder(reminder.id);
            else await completeReminder(reminder.id);
          })
        }
        className={cn(
          "mt-0.5 size-4 rounded border grid place-items-center transition-colors disabled:opacity-50 shrink-0",
          isDone
            ? "bg-status-offer/15 border-status-offer/40 text-status-offer"
            : "border-border-strong text-transparent hover:text-fg hover:border-fg"
        )}
      >
        <Check className="size-3" />
      </button>
      <div className={cn("min-w-0 flex-1", isDone && "opacity-50")}>
        <p className={cn("text-sm leading-snug", isDone && "line-through text-fg-muted")}>
          {reminder.note}
        </p>
        <p className="text-[11px] font-mono text-fg-subtle mt-0.5">
          {formatMonoDate(reminder.dueAt)} ·{" "}
          {new Date(reminder.dueAt).toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </div>
      <button
        type="button"
        onClick={() =>
          startTransition(async () => {
            await deleteReminder(reminder.id);
          })
        }
        disabled={pending}
        aria-label="Delete reminder"
        className="opacity-0 group-hover:opacity-100 size-6 grid place-items-center rounded text-fg-subtle hover:text-status-rejected transition-all disabled:opacity-50"
      >
        <Trash2 className="size-3" />
      </button>
    </li>
  );
}

function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
