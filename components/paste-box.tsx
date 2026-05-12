"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowRight, Loader2, Plus } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ExtractConfirmDialog } from "./extract-confirm-dialog";
import { cn } from "@/lib/utils";
import type { ExtractResult } from "@/lib/extract";

export function PasteBox({ prefillUrl }: { prefillUrl?: string }) {
  const [url, setUrl] = useState("");
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [extracted, setExtracted] = useState<ExtractResult | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const prefillHandled = useRef(false);

  async function runExtract(target: string) {
    setError(null);
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target }),
      });
      const json = (await res.json()) as ExtractResult | { error: string };
      if ("error" in json) {
        setError(json.error);
        return;
      }
      setExtracted(json);
      setDialogOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  useEffect(() => {
    if (prefillHandled.current || !prefillUrl) return;
    prefillHandled.current = true;
    setUrl(prefillUrl);
    startTransition(() => {
      void runExtract(prefillUrl).finally(() => {
        const next = new URLSearchParams(params.toString());
        next.delete("addUrl");
        const qs = next.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillUrl]);

  function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    const target = url.trim();
    if (!target) return;
    startTransition(() => void runExtract(target));
  }

  function handleManualOpen() {
    setExtracted({
      detectedBoard: "unknown",
      fields: { url: url.trim() || "" },
      confidence: "none",
      source: "none",
    });
    setDialogOpen(true);
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="surface-card p-4">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "flex-1 flex items-center gap-2.5 rounded-md border border-border bg-surface-2 px-3 transition-colors",
              "focus-within:border-border-strong focus-within:bg-surface"
            )}
          >
            <Plus className="size-4 text-fg-subtle shrink-0" />
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste a job posting URL — LinkedIn, Indeed, Greenhouse, Lever, Workday, Ashby…"
              type="url"
              disabled={busy}
              className="flex-1 h-10 bg-transparent outline-none text-sm text-fg placeholder:text-fg-subtle disabled:opacity-50"
            />
            {url && !busy && (
              <button
                type="button"
                onClick={() => setUrl("")}
                className="text-xs text-fg-subtle hover:text-fg font-mono"
              >
                clear
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={busy || !url.trim()}
            className={cn(
              "h-10 px-4 inline-flex items-center gap-1.5 rounded-md text-sm font-medium transition-colors",
              "bg-fg text-bg hover:bg-fg/90",
              "disabled:bg-surface-3 disabled:text-fg-subtle disabled:cursor-not-allowed"
            )}
          >
            {busy ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Extracting
              </>
            ) : (
              <>
                Extract
                <ArrowRight className="size-3.5" />
              </>
            )}
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs">
          {error ? (
            <span className="text-status-rejected font-mono">⚠ {error}</span>
          ) : (
            <span className="text-fg-subtle">
              Auto-detects the board and pre-fills fields. You confirm before saving.
            </span>
          )}
          <button
            type="button"
            onClick={handleManualOpen}
            className="text-fg-muted hover:text-fg transition-colors"
          >
            Add manually →
          </button>
        </div>
      </form>

      {extracted && (
        <ExtractConfirmDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          extracted={extracted}
          onSaved={() => {
            setUrl("");
            setExtracted(null);
          }}
        />
      )}
    </>
  );
}
