"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X, Sparkles } from "lucide-react";
import { useState, useTransition } from "react";
import { createApplication } from "@/app/(dashboard)/actions";
import type { ExtractResult } from "@/lib/extract";
import {
  STATUSES,
  type EmploymentType,
  type Remote,
  type Status,
} from "@/lib/db/schema";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  extracted: ExtractResult;
  onSaved?: () => void;
};

export function ExtractConfirmDialog({ open, onOpenChange, extracted, onSaved }: Props) {
  const [title, setTitle] = useState(extracted.fields.title ?? "");
  const [company, setCompany] = useState(extracted.fields.company ?? "");
  const [location, setLocation] = useState(extracted.fields.location ?? "");
  const [url, setUrl] = useState(extracted.fields.url);
  const [salaryMin, setSalaryMin] = useState(
    extracted.fields.salaryMin?.toString() ?? ""
  );
  const [salaryMax, setSalaryMax] = useState(
    extracted.fields.salaryMax?.toString() ?? ""
  );
  const [salaryCurrency, setSalaryCurrency] = useState(
    extracted.fields.salaryCurrency ?? "USD"
  );
  const [employmentType, setEmploymentType] = useState<EmploymentType | "">(
    extracted.fields.employmentType ?? ""
  );
  const [remote, setRemote] = useState<Remote | "">(extracted.fields.remote ?? "");
  const [status, setStatus] = useState<Status>("applied");
  const [tags, setTags] = useState("");
  const [notes, setNotes] = useState("");
  const [recruiterName, setRecruiterName] = useState("");
  const [recruiterEmail, setRecruiterEmail] = useState("");
  const [recruiterUrl, setRecruiterUrl] = useState("");
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !company.trim() || !url.trim()) {
      setError("Title, company, and URL are required");
      return;
    }
    setError(null);

    startTransition(async () => {
      const res = await createApplication({
        title: title.trim(),
        company: company.trim(),
        location: location.trim() || undefined,
        url: url.trim(),
        source: extracted.detectedBoard,
        salaryMin: salaryMin ? parseInt(salaryMin, 10) : undefined,
        salaryMax: salaryMax ? parseInt(salaryMax, 10) : undefined,
        salaryCurrency: salaryCurrency || undefined,
        employmentType: (employmentType || undefined) as EmploymentType | undefined,
        remote: (remote || undefined) as Remote | undefined,
        status,
        notes: notes.trim() || undefined,
        jobDescription: extracted.jobDescription,
        recruiterName: recruiterName.trim() || undefined,
        recruiterEmail: recruiterEmail.trim() || undefined,
        recruiterUrl: recruiterUrl.trim() || undefined,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });

      if (res.ok) {
        onSaved?.();
        onOpenChange(false);
      } else {
        setError(res.error);
      }
    });
  }

  const confidenceColor =
    extracted.confidence === "high"
      ? "text-status-offer"
      : extracted.confidence === "medium"
        ? "text-status-screening"
        : extracted.confidence === "low"
          ? "text-status-rejected"
          : "text-fg-subtle";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(94vw,600px)] max-h-[90vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 surface-card shadow-[0_24px_60px_-12px_rgba(0,0,0,0.6)] p-0 rounded-xl">
          <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-border">
            <div>
              <Dialog.Title className="text-lg font-medium text-fg tracking-tight">
                Confirm new entry
              </Dialog.Title>
              <Dialog.Description className="flex items-center gap-1.5 text-xs text-fg-muted mt-1 font-mono">
                <Sparkles className="size-3" />
                <span>
                  {extracted.detectedBoard} ·{" "}
                  <span className={confidenceColor}>
                    {extracted.source === "llm" ? "AI-extracted" : extracted.source === "parser" ? "parsed" : "manual"}
                  </span>
                  {extracted.confidence !== "none" && (
                    <span className="text-fg-subtle"> · {extracted.confidence} confidence</span>
                  )}
                </span>
              </Dialog.Description>
            </div>
            <Dialog.Close
              className="size-7 grid place-items-center rounded-md text-fg-subtle hover:text-fg hover:bg-surface-2 transition-colors"
              aria-label="Close"
            >
              <X className="size-4" />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSave} className="px-6 py-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Job title" required className="col-span-2">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputClass}
                  placeholder="Senior Frontend Engineer"
                />
              </Field>
              <Field label="Company" required>
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className={inputClass}
                  placeholder="Acme Inc."
                />
              </Field>
              <Field label="Location">
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className={inputClass}
                  placeholder="Remote / SF, CA"
                />
              </Field>
            </div>

            <Field label="URL" required>
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className={cn(inputClass, "font-mono text-xs")}
              />
            </Field>

            <div className="grid grid-cols-[1fr_1fr_80px] gap-3">
              <Field label="Salary min">
                <input
                  inputMode="numeric"
                  value={salaryMin}
                  onChange={(e) => setSalaryMin(e.target.value)}
                  placeholder="120000"
                  className={cn(inputClass, "font-mono")}
                />
              </Field>
              <Field label="Salary max">
                <input
                  inputMode="numeric"
                  value={salaryMax}
                  onChange={(e) => setSalaryMax(e.target.value)}
                  placeholder="160000"
                  className={cn(inputClass, "font-mono")}
                />
              </Field>
              <Field label="Currency">
                <input
                  value={salaryCurrency}
                  onChange={(e) =>
                    setSalaryCurrency(e.target.value.toUpperCase().slice(0, 3))
                  }
                  maxLength={3}
                  className={cn(inputClass, "font-mono")}
                />
              </Field>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <Field label="Type">
                <select
                  value={employmentType}
                  onChange={(e) =>
                    setEmploymentType(e.target.value as EmploymentType | "")
                  }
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
                  onChange={(e) => setRemote(e.target.value as Remote | "")}
                  className={selectClass}
                >
                  <option value="">—</option>
                  <option value="onsite">On-site</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="remote">Remote</option>
                </select>
              </Field>
              <Field label="Status">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Status)}
                  className={selectClass}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s[0].toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Tags">
              <input
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="referral, dream, reach"
                className={inputClass}
              />
            </Field>

            <details className="border border-border rounded-md bg-surface-2/40 group">
              <summary className="cursor-pointer list-none px-3 py-2 text-[11px] uppercase tracking-[0.06em] text-fg-subtle font-medium hover:text-fg flex items-center justify-between">
                Recruiter (optional)
                <span className="text-fg-subtle group-open:rotate-180 transition-transform">▾</span>
              </summary>
              <div className="px-3 pb-3 pt-1 grid grid-cols-2 gap-3">
                <Field label="Name" className="col-span-2">
                  <input
                    value={recruiterName}
                    onChange={(e) => setRecruiterName(e.target.value)}
                    placeholder="Jane Doe"
                    className={inputClass}
                  />
                </Field>
                <Field label="Email">
                  <input
                    type="email"
                    value={recruiterEmail}
                    onChange={(e) => setRecruiterEmail(e.target.value)}
                    placeholder="jane@example.com"
                    className={cn(inputClass, "font-mono text-xs")}
                  />
                </Field>
                <Field label="LinkedIn / URL">
                  <input
                    type="url"
                    value={recruiterUrl}
                    onChange={(e) => setRecruiterUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/…"
                    className={cn(inputClass, "font-mono text-xs")}
                  />
                </Field>
              </div>
            </details>

            <Field label="Notes">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className={cn(inputClass, "resize-none leading-relaxed py-2")}
              />
            </Field>

            {error && (
              <p className="text-xs text-status-rejected font-mono">⚠ {error}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border -mx-6 px-6">
              <Dialog.Close
                type="button"
                className="h-9 px-3 text-sm text-fg-muted hover:text-fg rounded-md hover:bg-surface-2 transition-colors"
              >
                Cancel
              </Dialog.Close>
              <button
                type="submit"
                disabled={busy}
                className={cn(
                  "h-9 px-4 inline-flex items-center gap-1.5 rounded-md text-sm font-medium transition-colors",
                  "bg-fg text-bg hover:bg-fg/90 disabled:opacity-60"
                )}
              >
                {busy ? "Saving…" : "Save entry"}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Field({
  label,
  required,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="block text-[11px] uppercase tracking-[0.06em] text-fg-subtle mb-1.5 font-medium">
        {label}
        {required ? <span className="text-status-rejected ml-0.5">*</span> : null}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full h-9 px-3 rounded-md border border-border bg-surface-2 text-sm text-fg placeholder:text-fg-subtle outline-none transition-colors focus:border-border-strong focus:bg-surface";

const selectClass =
  "w-full h-9 px-2.5 rounded-md border border-border bg-surface-2 text-sm text-fg outline-none transition-colors focus:border-border-strong focus:bg-surface font-mono";
