"use client";

import * as Dialog from "@radix-ui/react-dialog";
import {
  CalendarClock,
  CheckCircle2,
  FileText,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { useCallback, useRef, useState, useTransition } from "react";
import {
  importCsvContent,
  saveCsvSchedule,
  type CsvImportResult,
} from "@/app/(dashboard)/actions";
import { parseCsv, normaliseHeader } from "@/lib/csv/parse";
import { cn } from "@/lib/utils";

// Fields we recognise after normalisation
const KNOWN_FIELDS = new Set([
  "title", "company", "url", "location", "status", "applied_at",
  "salary_min", "salary_max", "salary_currency", "employment_type",
  "remote", "notes", "source", "recruiter_name", "recruiter_email",
  "recruiter_url", "job_description",
]);

const REQUIRED_FIELDS = ["title", "company", "url"];

// ─── types ────────────────────────────────────────────────────────────────────

type Step = "drop" | "preview" | "result";

type ParsedPreview = {
  rawHeaders: string[];
  mappedHeaders: string[];
  rows: Record<string, string>[];
  totalRows: number;
  missingRequired: string[];
  csvText: string;
};

// ─── main component ───────────────────────────────────────────────────────────

export function CsvImportDialog() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("drop");
  const [preview, setPreview] = useState<ParsedPreview | null>(null);
  const [result, setResult] = useState<CsvImportResult | null>(null);
  const [dragging, setDragging] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  // schedule options
  const [saveSchedule, setSaveSchedule] = useState(false);
  const [scheduleName, setScheduleName] = useState("");
  const [frequency, setFrequency] = useState<"daily" | "weekly">("weekly");

  const [busy, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  function resetState() {
    setStep("drop");
    setPreview(null);
    setResult(null);
    setParseError(null);
    setSaveSchedule(false);
    setScheduleName("");
    setFrequency("weekly");
    if (fileRef.current) fileRef.current.value = "";
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) setTimeout(resetState, 300); // after close animation
  }

  function processFile(file: File) {
    setParseError(null);
    if (!file.name.endsWith(".csv") && file.type !== "text/csv") {
      setParseError("Please upload a .csv file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const csvText = e.target?.result as string;
      try {
        const rows = parseCsv(csvText);
        if (rows.length === 0) {
          setParseError("The file appears to be empty or has no data rows.");
          return;
        }
        const rawHeaders = Object.keys(rows[0]);
        const mappedHeaders = rawHeaders.map(normaliseHeader);
        const missingRequired = REQUIRED_FIELDS.filter(
          (f) => !mappedHeaders.includes(f)
        );
        setPreview({
          rawHeaders,
          mappedHeaders,
          rows: rows.slice(0, 5),
          totalRows: rows.length,
          missingRequired,
          csvText,
        });
        setStep("preview");
        // pre-fill schedule name from filename
        setScheduleName(file.name.replace(/\.csv$/i, ""));
      } catch {
        setParseError("Failed to parse the file. Make sure it's a valid CSV.");
      }
    };
    reader.readAsText(file);
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleImport() {
    if (!preview) return;
    startTransition(async () => {
      const res = await importCsvContent(preview.csvText);
      if (saveSchedule && scheduleName.trim()) {
        await saveCsvSchedule({
          name: scheduleName.trim(),
          csvContent: preview.csvText,
          frequency,
        });
      }
      setResult(res);
      setStep("result");
    });
  }

  return (
    <>
      {/* Trigger */}
      <button
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex items-center gap-1.5 h-9 px-3 rounded-md text-sm font-medium transition-colors",
          "border border-border text-fg-muted hover:text-fg hover:border-border-strong hover:bg-surface-2"
        )}
        title="Import from CSV"
      >
        <Upload className="size-3.5" />
        Import CSV
      </button>

      <Dialog.Root open={open} onOpenChange={handleOpenChange}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(94vw,640px)] max-h-[90vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 surface-card shadow-[0_24px_60px_-12px_rgba(0,0,0,0.6)] p-0 rounded-xl">

            {/* Header */}
            <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-border">
              <div>
                <Dialog.Title className="text-lg font-medium text-fg tracking-tight">
                  Import from CSV
                </Dialog.Title>
                <Dialog.Description className="text-xs text-fg-muted mt-1">
                  {step === "drop" && "Upload a CSV file to bulk-import job applications."}
                  {step === "preview" && `${preview?.totalRows} row${preview?.totalRows === 1 ? "" : "s"} detected — review before importing.`}
                  {step === "result" && "Import complete."}
                </Dialog.Description>
              </div>
              <Dialog.Close
                className="size-7 grid place-items-center rounded-md text-fg-subtle hover:text-fg hover:bg-surface-2 transition-colors"
                aria-label="Close"
              >
                <X className="size-4" />
              </Dialog.Close>
            </div>

            <div className="px-6 py-5">
              {step === "drop" && (
                <DropStep
                  dragging={dragging}
                  parseError={parseError}
                  fileRef={fileRef}
                  onDrop={handleDrop}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onFileInput={handleFileInput}
                />
              )}

              {step === "preview" && preview && (
                <PreviewStep
                  preview={preview}
                  saveSchedule={saveSchedule}
                  setSaveSchedule={setSaveSchedule}
                  scheduleName={scheduleName}
                  setScheduleName={setScheduleName}
                  frequency={frequency}
                  setFrequency={setFrequency}
                  busy={busy}
                  onBack={resetState}
                  onImport={handleImport}
                />
              )}

              {step === "result" && result && (
                <ResultStep
                  result={result}
                  savedSchedule={saveSchedule && !!scheduleName.trim()}
                  scheduleName={scheduleName}
                  frequency={frequency}
                  onClose={() => handleOpenChange(false)}
                  onImportAnother={resetState}
                />
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

// ─── Drop step ────────────────────────────────────────────────────────────────

function DropStep({
  dragging, parseError, fileRef,
  onDrop, onDragOver, onDragLeave, onFileInput,
}: {
  dragging: boolean;
  parseError: string | null;
  fileRef: React.RefObject<HTMLInputElement | null>;
  onDrop: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onFileInput: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div className="space-y-4">
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => fileRef.current?.click()}
        className={cn(
          "border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors select-none",
          dragging
            ? "border-fg bg-surface-2"
            : "border-border hover:border-border-strong hover:bg-surface-2/50"
        )}
      >
        <FileText className="size-8 mx-auto mb-3 text-fg-subtle" />
        <p className="text-sm text-fg">Drop a CSV file here</p>
        <p className="text-xs text-fg-subtle mt-1">or click to browse</p>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={onFileInput}
        />
      </div>

      {parseError && (
        <p className="text-xs text-status-rejected font-mono">⚠ {parseError}</p>
      )}

      {/* Format hint */}
      <div className="border border-border rounded-lg p-4 bg-surface-2/40 text-xs text-fg-subtle space-y-1.5">
        <p className="font-medium text-fg-muted uppercase tracking-[0.06em] text-[10px]">Expected CSV columns</p>
        <p><span className="font-mono text-fg-muted">title</span>, <span className="font-mono text-fg-muted">company</span>, <span className="font-mono text-fg-muted">url</span> — required</p>
        <p>Optional: <span className="font-mono">location, status, applied_at, salary_min, salary_max, currency, employment_type, remote, notes, source, recruiter_name, recruiter_email</span></p>
        <p className="text-fg-subtle/70">Column names are case-insensitive. Common aliases like "Job Title", "Date Applied", "Employer" are recognised.</p>
      </div>
    </div>
  );
}

// ─── Preview step ─────────────────────────────────────────────────────────────

function PreviewStep({
  preview, saveSchedule, setSaveSchedule,
  scheduleName, setScheduleName,
  frequency, setFrequency,
  busy, onBack, onImport,
}: {
  preview: ParsedPreview;
  saveSchedule: boolean;
  setSaveSchedule: (v: boolean) => void;
  scheduleName: string;
  setScheduleName: (v: string) => void;
  frequency: "daily" | "weekly";
  setFrequency: (v: "daily" | "weekly") => void;
  busy: boolean;
  onBack: () => void;
  onImport: () => void;
}) {
  const recognisedCount = preview.mappedHeaders.filter((h) => KNOWN_FIELDS.has(h)).length;
  const hasErrors = preview.missingRequired.length > 0;

  return (
    <div className="space-y-4">
      {/* Column mapping summary */}
      <div className="border border-border rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-border bg-surface-2/50 flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-[0.06em] font-medium text-fg-muted">
            Columns detected
          </span>
          <span className="text-xs font-mono text-fg-subtle">
            {recognisedCount}/{preview.rawHeaders.length} recognised
          </span>
        </div>
        <div className="px-4 py-3 flex flex-wrap gap-1.5">
          {preview.rawHeaders.map((raw, i) => {
            const mapped = preview.mappedHeaders[i];
            const known = KNOWN_FIELDS.has(mapped);
            const required = REQUIRED_FIELDS.includes(mapped);
            return (
              <span
                key={i}
                className={cn(
                  "px-2 py-0.5 rounded text-[11px] font-mono border",
                  required
                    ? "border-status-offer/40 bg-status-offer/10 text-status-offer"
                    : known
                    ? "border-border-strong bg-surface-3 text-fg-muted"
                    : "border-border bg-surface text-fg-subtle"
                )}
                title={raw !== mapped ? `→ ${mapped}` : undefined}
              >
                {raw}
                {raw.toLowerCase() !== mapped && (
                  <span className="opacity-50"> → {mapped}</span>
                )}
              </span>
            );
          })}
        </div>
      </div>

      {/* Missing required fields warning */}
      {hasErrors && (
        <div className="border border-status-rejected/40 bg-status-rejected/10 rounded-lg px-4 py-3 text-xs text-status-rejected font-mono">
          ⚠ Missing required column{preview.missingRequired.length > 1 ? "s" : ""}:{" "}
          {preview.missingRequired.join(", ")}. Import will fail for rows without these.
        </div>
      )}

      {/* Data preview table */}
      <div className="border border-border rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-border bg-surface-2/50 text-[11px] uppercase tracking-[0.06em] font-medium text-fg-muted">
          Preview — first {preview.rows.length} of {preview.totalRows} rows
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                {preview.rawHeaders.slice(0, 6).map((h, i) => (
                  <th key={i} className="px-3 py-2 text-left font-mono text-fg-subtle font-normal whitespace-nowrap">
                    {h}
                  </th>
                ))}
                {preview.rawHeaders.length > 6 && (
                  <th className="px-3 py-2 text-left text-fg-subtle font-normal">
                    +{preview.rawHeaders.length - 6} more
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {preview.rows.map((row, ri) => (
                <tr key={ri} className="border-b border-border last:border-0 hover:bg-surface-2/40">
                  {Object.values(row).slice(0, 6).map((val, ci) => (
                    <td key={ci} className="px-3 py-2 text-fg-muted max-w-[160px] truncate">
                      {val || <span className="text-fg-subtle/50">—</span>}
                    </td>
                  ))}
                  {Object.values(row).length > 6 && (
                    <td className="px-3 py-2 text-fg-subtle">…</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Schedule toggle */}
      <div className="border border-border rounded-lg overflow-hidden">
        <label className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-surface-2/40 transition-colors">
          <input
            type="checkbox"
            checked={saveSchedule}
            onChange={(e) => setSaveSchedule(e.target.checked)}
            className="rounded border-border accent-fg"
          />
          <div className="flex items-center gap-2 flex-1">
            <CalendarClock className="size-4 text-fg-subtle" />
            <span className="text-sm text-fg">Save for scheduled re-scan</span>
          </div>
          <span className="text-xs text-fg-subtle">Re-import new rows automatically</span>
        </label>

        {saveSchedule && (
          <div className="px-4 pb-4 pt-1 border-t border-border grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[11px] uppercase tracking-[0.06em] text-fg-subtle mb-1.5 font-medium">
                Schedule name
              </span>
              <input
                value={scheduleName}
                onChange={(e) => setScheduleName(e.target.value)}
                placeholder="My job tracker"
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="block text-[11px] uppercase tracking-[0.06em] text-fg-subtle mb-1.5 font-medium">
                Frequency
              </span>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as "daily" | "weekly")}
                className={selectClass}
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly (Mondays)</option>
              </select>
            </label>
          </div>
        )}
      </div>

      {/* Footer buttons */}
      <div className="flex items-center justify-between pt-2 border-t border-border -mx-6 px-6">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 text-sm text-fg-muted hover:text-fg rounded-md hover:bg-surface-2 transition-colors"
        >
          ← Choose different file
        </button>
        <button
          type="button"
          onClick={onImport}
          disabled={busy || hasErrors}
          className={cn(
            "h-9 px-4 inline-flex items-center gap-1.5 rounded-md text-sm font-medium transition-colors",
            "bg-fg text-bg hover:bg-fg/90 disabled:opacity-50 disabled:cursor-not-allowed"
          )}
        >
          {busy ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              Importing…
            </>
          ) : (
            <>
              Import {preview.totalRows} row{preview.totalRows === 1 ? "" : "s"}
            </>
          )}
        </button>
      </div>
    </div>
  );
}

// ─── Result step ──────────────────────────────────────────────────────────────

function ResultStep({
  result, savedSchedule, scheduleName, frequency,
  onClose, onImportAnother,
}: {
  result: CsvImportResult;
  savedSchedule: boolean;
  scheduleName: string;
  frequency: "daily" | "weekly";
  onClose: () => void;
  onImportAnother: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-4">
        <div className="size-10 rounded-full bg-status-offer/15 grid place-items-center flex-none">
          <CheckCircle2 className="size-5 text-status-offer" />
        </div>
        <div>
          <p className="text-sm font-medium text-fg">
            {result.imported === 0
              ? "Nothing new to import"
              : `${result.imported} application${result.imported === 1 ? "" : "s"} imported`}
          </p>
          <p className="text-xs text-fg-muted mt-0.5 font-mono">
            {result.skipped > 0 && `${result.skipped} skipped (duplicates or parse errors)`}
            {result.skipped === 0 && result.imported > 0 && "All rows imported successfully"}
          </p>
        </div>
      </div>

      {savedSchedule && (
        <div className="border border-border rounded-lg px-4 py-3 flex items-center gap-3 bg-surface-2/40">
          <CalendarClock className="size-4 text-fg-subtle shrink-0" />
          <div className="text-xs text-fg-muted">
            Saved as <span className="text-fg font-medium">"{scheduleName}"</span> — will re-scan{" "}
            <span className="font-mono">{frequency}</span> and import any new rows.
          </div>
        </div>
      )}

      {result.errors.length > 0 && (
        <details className="border border-border rounded-lg overflow-hidden">
          <summary className="px-4 py-2.5 text-[11px] uppercase tracking-[0.06em] text-fg-subtle font-medium cursor-pointer hover:text-fg hover:bg-surface-2/40 transition-colors">
            {result.errors.length} row error{result.errors.length === 1 ? "" : "s"}
          </summary>
          <ul className="px-4 py-3 text-xs font-mono space-y-1 text-fg-muted border-t border-border">
            {result.errors.map((e, i) => (
              <li key={i}>Row {e.row}: {e.reason}</li>
            ))}
          </ul>
        </details>
      )}

      <div className="flex items-center justify-end gap-2 pt-2 border-t border-border -mx-6 px-6">
        <button
          type="button"
          onClick={onImportAnother}
          className="h-9 px-3 text-sm text-fg-muted hover:text-fg rounded-md hover:bg-surface-2 transition-colors"
        >
          Import another
        </button>
        <button
          type="button"
          onClick={onClose}
          className={cn(
            "h-9 px-4 inline-flex items-center rounded-md text-sm font-medium transition-colors",
            "bg-fg text-bg hover:bg-fg/90"
          )}
        >
          Done
        </button>
      </div>
    </div>
  );
}

// ─── shared input styles ──────────────────────────────────────────────────────

const inputClass =
  "w-full h-9 px-3 rounded-md border border-border bg-surface-2 text-sm text-fg placeholder:text-fg-subtle outline-none transition-colors focus:border-border-strong focus:bg-surface";

const selectClass =
  "w-full h-9 px-2.5 rounded-md border border-border bg-surface-2 text-sm text-fg outline-none transition-colors focus:border-border-strong focus:bg-surface font-mono";
