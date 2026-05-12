"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Trash2 } from "lucide-react";
import { StatusPill } from "./status-pill";
import {
  deleteApplication,
  updateApplication,
  updateStatus,
} from "@/app/(dashboard)/actions";
import {
  STATUSES,
  type Application,
  type EmploymentType,
  type Remote,
  type Status,
} from "@/lib/db/schema";
import { cn } from "@/lib/utils";

export function ApplicationEditor({ application }: { application: Application }) {
  const [status, setStatusValue] = useState<Status>(application.status);
  const [location, setLocation] = useState(application.location ?? "");
  const [salaryMin, setSalaryMin] = useState(application.salaryMin?.toString() ?? "");
  const [salaryMax, setSalaryMax] = useState(application.salaryMax?.toString() ?? "");
  const [salaryCurrency, setSalaryCurrency] = useState(application.salaryCurrency ?? "");
  const [employmentType, setEmploymentType] = useState<EmploymentType | "">(
    application.employmentType ?? ""
  );
  const [remote, setRemote] = useState<Remote | "">(application.remote ?? "");
  const [notes, setNotes] = useState(application.notes ?? "");
  const [tags, setTags] = useState(application.tags.join(", "));
  const [busy, startTransition] = useTransition();
  const [savedAt, setSavedAt] = useState<number | null>(null);

  function save() {
    startTransition(async () => {
      await updateApplication(application.id, {
        location: location.trim() || undefined,
        salaryMin: salaryMin ? parseInt(salaryMin, 10) : undefined,
        salaryMax: salaryMax ? parseInt(salaryMax, 10) : undefined,
        salaryCurrency: salaryCurrency || undefined,
        employmentType: (employmentType || undefined) as EmploymentType | undefined,
        remote: (remote || undefined) as Remote | undefined,
        notes: notes.trim() || undefined,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setSavedAt(Date.now());
    });
  }

  function handleStatus(next: Status) {
    setStatusValue(next);
    startTransition(async () => {
      await updateStatus(application.id, next);
      setSavedAt(Date.now());
    });
  }

  function handleDelete() {
    if (!confirm("Delete this entry? This cannot be undone.")) return;
    startTransition(async () => {
      await deleteApplication(application.id);
    });
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
      <div className="space-y-6">
        <Card title="Status">
          <div className="flex flex-wrap gap-2 pt-1">
            {STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => handleStatus(s)}
                className={cn(
                  "transition-opacity",
                  s === status ? "opacity-100" : "opacity-35 hover:opacity-75"
                )}
              >
                <StatusPill status={s} />
              </button>
            ))}
          </div>
        </Card>

        <Card title="Details">
          <div className="space-y-4">
            <Field label="Location">
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                onBlur={save}
                placeholder="Remote / City, State"
                className={inputClass}
              />
            </Field>

            <div className="grid grid-cols-[1fr_1fr_90px] gap-3">
              <Field label="Salary min">
                <input
                  inputMode="numeric"
                  value={salaryMin}
                  onChange={(e) => setSalaryMin(e.target.value)}
                  onBlur={save}
                  placeholder="120000"
                  className={cn(inputClass, "font-mono")}
                />
              </Field>
              <Field label="Salary max">
                <input
                  inputMode="numeric"
                  value={salaryMax}
                  onChange={(e) => setSalaryMax(e.target.value)}
                  onBlur={save}
                  placeholder="160000"
                  className={cn(inputClass, "font-mono")}
                />
              </Field>
              <Field label="Currency">
                <input
                  value={salaryCurrency}
                  maxLength={3}
                  onChange={(e) => setSalaryCurrency(e.target.value.toUpperCase())}
                  onBlur={save}
                  placeholder="USD"
                  className={cn(inputClass, "font-mono")}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Type">
                <select
                  value={employmentType}
                  onChange={(e) => {
                    setEmploymentType(e.target.value as EmploymentType | "");
                    save();
                  }}
                  className={selectClass}
                >
                  <option value="">—</option>
                  <option value="full_time">Full-time</option>
                  <option value="part_time">Part-time</option>
                  <option value="contract">Contract</option>
                  <option value="internship">Internship</option>
                </select>
              </Field>
              <Field label="Work mode">
                <select
                  value={remote}
                  onChange={(e) => {
                    setRemote(e.target.value as Remote | "");
                    save();
                  }}
                  className={selectClass}
                >
                  <option value="">—</option>
                  <option value="onsite">On-site</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="remote">Remote</option>
                </select>
              </Field>
            </div>

            <Field label="Tags">
              <input
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                onBlur={save}
                placeholder="referral, dream"
                className={inputClass}
              />
            </Field>
          </div>
        </Card>

        <Card title="Notes">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={save}
            rows={8}
            placeholder="Recruiter contact, prep notes, interview feedback…"
            className={cn(inputClass, "resize-y leading-relaxed py-3")}
          />
        </Card>
      </div>

      <aside className="space-y-3">
        <Card title="Currently">
          <div className="pt-1">
            <StatusPill status={status} />
          </div>
        </Card>

        <Card title="Activity">
          <div className="flex items-center gap-2 text-xs font-mono text-fg-muted">
            {busy ? (
              <>
                <Loader2 className="size-3 animate-spin text-fg-subtle" />
                <span>Saving…</span>
              </>
            ) : savedAt ? (
              <>
                <Check className="size-3 text-status-offer" />
                <span>Saved</span>
              </>
            ) : (
              <span className="text-fg-subtle">No unsaved changes</span>
            )}
          </div>
        </Card>

        <button
          type="button"
          onClick={handleDelete}
          disabled={busy}
          className={cn(
            "w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-md border border-border bg-surface text-sm",
            "text-fg-muted hover:text-status-rejected hover:border-status-rejected/40 transition-colors",
            "disabled:opacity-40"
          )}
        >
          <Trash2 className="size-3.5" />
          Delete entry
        </button>
      </aside>
    </div>
  );
}

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="surface-card p-5">
      <h3 className="text-[11px] uppercase tracking-[0.08em] text-fg-subtle font-medium mb-3">
        {title}
      </h3>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] uppercase tracking-[0.06em] text-fg-subtle mb-1.5 font-medium">
        {label}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full h-9 px-3 rounded-md border border-border bg-surface-2 text-sm text-fg placeholder:text-fg-subtle outline-none transition-colors focus:border-border-strong focus:bg-surface";
const selectClass =
  "w-full h-9 px-2.5 rounded-md border border-border bg-surface-2 text-sm text-fg outline-none transition-colors focus:border-border-strong focus:bg-surface font-mono";
